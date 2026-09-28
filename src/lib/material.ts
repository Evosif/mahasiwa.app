import { notFound, redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { Material } from "@/models/Material";

/**
 * Ambil materi milik pengguna yang sedang masuk (404 bila bukan miliknya).
 * `ready`: halaman fitur (flashcard, kuis, bab, …) butuh ringkasan jadi; kalau masih diproses/gagal, kembali ke halaman materi.
 */
export async function loadMaterial(id: string, { ready = true }: { ready?: boolean } = {}) {
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const m = await Material.findOne({ _id: id, userId: user._id }).select("-text").lean();
  if (!m) notFound();
  if (ready && m.status !== "ready") redirect(`/materi/${id}`);
  return { user, m };
}
