import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { chatStream } from "@/lib/ai";
import { chatTitle, tutorMessages, userProfilePrompt } from "@/lib/study";
import { ChatThread } from "@/models/ChatThread";
import { Material } from "@/models/Material";

export const maxDuration = 300;

/**
 * Kirim pesan ke AI Tutor. Membalas stream teks;
 * header `X-Thread-Id` berisi id percakapan (dibuat baru bila belum ada).
 */
export const POST = withAuth(async (req, session) => {
  const raw = await req.json().catch(() => null);
  const body = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return jsonError("Pesan kosong");
  if (message.length > 20_000) return jsonError("Pesan terlalu panjang");

  let threadId: string;
  let threadMaterialId: string | undefined;
  let titleJob: Promise<unknown> | undefined;
  if (body.threadId) {
    if (typeof body.threadId !== "string" || !isValidObjectId(body.threadId)) return jsonError("Percakapan tidak ditemukan", 404);
    const thread = await ChatThread.findOne({ _id: body.threadId, userId: session.userId }).select("materialId").lean();
    if (!thread) return jsonError("Percakapan tidak ditemukan", 404);
    threadId = String(thread._id);
    threadMaterialId = thread.materialId ? String(thread.materialId) : undefined;
  } else {
    if (body.materialId) {
      if (typeof body.materialId !== "string" || !isValidObjectId(body.materialId) || !(await Material.exists({ _id: body.materialId, userId: session.userId })))
        return jsonError("Materi tidak ditemukan", 404);
      threadMaterialId = body.materialId;
    }
    const title = (typeof body.title === "string" && body.title.trim() ? body.title.trim() : message).split("\n")[0].slice(0, 80);
    const thread = await ChatThread.create({
      userId: session.userId,
      kind: "tutor",
      materialId: threadMaterialId,
      title,
      messages: [],
    });
    threadId = String(thread._id);
    // Judul percakapan dibuat AI dari pertanyaan pertama, bersamaan dengan jawabannya
    titleJob = chatTitle(message)
      .then(async (nextTitle) => {
        if (nextTitle) await ChatThread.updateOne({ _id: threadId, userId: session.userId }, { title: nextTitle });
      })
      .catch(() => {});
  }

  // $push atomik: pesan tidak hilang bila ada permintaan lain (atau judul AI) yang menyimpan bersamaan.
  const updated = await ChatThread.findOneAndUpdate(
    { _id: threadId, userId: session.userId },
    // Simpan 200 pesan terakhir saja supaya dokumen tidak menembus batas ukuran MongoDB.
    { $push: { messages: { $each: [{ role: "user", content: message, createdAt: new Date() }], $slice: -200 } } },
    { returnDocument: "after", projection: { messages: 1 } },
  ).lean();
  if (!updated) return jsonError("Percakapan tidak ditemukan", 404);

  const history = (updated.messages ?? []).map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: m.content ?? "",
  }));
  const profile = await userProfilePrompt(session.userId);
  const messages = await tutorMessages(
    threadMaterialId,
    history,
    profile,
    Number.isInteger(body.chapter) && (body.chapter as number) >= 0 ? (body.chapter as number) : undefined,
  );

  const stream = await chatStream(
    messages,
    async (full) => {
      await ChatThread.updateOne(
        { _id: threadId, userId: session.userId },
        { $push: { messages: { $each: [{ role: "assistant", content: full, createdAt: new Date() }], $slice: -200 } } },
      );
      // Stream ditutup setelah judul tersimpan, jadi klien bisa langsung mengambilnya
      await titleJob;
    },
    { think: true, feature: "chat" },
  );
  track(session.userId, "chat");
  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Thread-Id": threadId, "Cache-Control": "no-cache" },
  });
});
