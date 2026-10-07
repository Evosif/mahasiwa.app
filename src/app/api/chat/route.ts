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
  const body = await req.json();
  const message = String(body.message ?? "").trim();
  if (!message) return jsonError("Pesan kosong");
  if (message.length > 20_000) return jsonError("Pesan terlalu panjang");

  let thread;
  let titleJob: Promise<unknown> | undefined;
  if (body.threadId) {
    if (!isValidObjectId(body.threadId)) return jsonError("Percakapan tidak ditemukan", 404);
    thread = await ChatThread.findOne({ _id: body.threadId, userId: session.userId });
    if (!thread) return jsonError("Percakapan tidak ditemukan", 404);
  } else {
    let materialId: string | undefined;
    if (body.materialId) {
      if (!isValidObjectId(body.materialId) || !(await Material.exists({ _id: body.materialId, userId: session.userId })))
        return jsonError("Materi tidak ditemukan", 404);
      materialId = body.materialId;
    }
    thread = await ChatThread.create({
      userId: session.userId,
      kind: "tutor",
      materialId,
      title: (body.title || message).split("\n")[0].slice(0, 80),
      messages: [],
    });
    // Judul percakapan dibuat AI dari pertanyaan pertama, bersamaan dengan jawabannya
    const id = thread._id;
    titleJob = chatTitle(message)
      .then(async (title) => {
        if (title) await ChatThread.updateOne({ _id: id }, { title });
      })
      .catch(() => {});
  }

  thread.messages.push({ role: "user", content: message, createdAt: new Date() });
  await thread.save();

  const history = thread.messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content ?? "" }));
  const profile = await userProfilePrompt(session.userId);
  const messages = await tutorMessages(
    thread.materialId ? String(thread.materialId) : undefined,
    history,
    profile,
    Number.isInteger(body.chapter) && body.chapter >= 0 ? body.chapter : undefined,
  );

  const threadId = String(thread._id);
  const stream = await chatStream(
    messages,
    async (full) => {
      await ChatThread.updateOne(
        { _id: threadId },
        { $push: { messages: { role: "assistant", content: full, createdAt: new Date() } } },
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
