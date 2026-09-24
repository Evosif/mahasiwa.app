import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { chatStream } from "@/lib/ai";
import { tugasSystemPrompt, tutorMessages, userProfilePrompt } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { ChatThread } from "@/models/ChatThread";
import { Material } from "@/models/Material";

export const maxDuration = 300;

/**
 * Kirim pesan ke AI Tutor / Bantuan Tugas. Membalas stream teks;
 * header `X-Thread-Id` berisi id percakapan (dibuat baru bila belum ada).
 */
export const POST = withAuth(async (req, session) => {
  const body = await req.json();
  const message = String(body.message ?? "").trim();
  if (!message) return jsonError("Pesan kosong");
  if (message.length > 20_000) return jsonError("Pesan terlalu panjang");

  let thread;
  if (body.threadId) {
    if (!isValidObjectId(body.threadId)) return jsonError("Percakapan tidak ditemukan", 404);
    thread = await ChatThread.findOne({ _id: body.threadId, userId: session.userId });
    if (!thread) return jsonError("Percakapan tidak ditemukan", 404);
  } else {
    const kind = body.kind === "tugas" ? "tugas" : "tutor";
    let materialId: string | undefined;
    if (body.materialId) {
      if (!isValidObjectId(body.materialId) || !(await Material.exists({ _id: body.materialId, userId: session.userId })))
        return jsonError("Materi tidak ditemukan", 404);
      materialId = body.materialId;
    }
    const problem = kind === "tugas" ? String(body.problem ?? message).slice(0, 30_000) : undefined;
    thread = await ChatThread.create({
      userId: session.userId,
      kind,
      materialId,
      problem,
      mode: ["pemandu", "penjelasan", "periksa"].includes(body.mode) ? body.mode : "pemandu",
      title: (body.title || (problem ?? message)).split("\n")[0].slice(0, 80),
      messages: [],
    });
    if (kind === "tugas") await awardXp(session.userId, XP.tugas);
  }

  if (typeof body.mode === "string" && ["pemandu", "penjelasan", "periksa"].includes(body.mode)) thread.mode = body.mode;
  thread.messages.push({ role: "user", content: message, createdAt: new Date() });
  await thread.save();

  const history = thread.messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content ?? "" }));
  const profile = await userProfilePrompt(session.userId);
  const messages =
    thread.kind === "tugas"
      ? [{ role: "system" as const, content: tugasSystemPrompt(thread.problem ?? "", thread.mode ?? "pemandu", profile) }, ...history.slice(-20)]
      : await tutorMessages(thread.materialId ? String(thread.materialId) : undefined, history, profile);

  const threadId = String(thread._id);
  const stream = await chatStream(messages, async (full) => {
    await ChatThread.updateOne(
      { _id: threadId },
      { $push: { messages: { role: "assistant", content: full, createdAt: new Date() } } },
    );
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Thread-Id": threadId, "Cache-Control": "no-cache" },
  });
});
