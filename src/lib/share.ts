import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { connectDB } from "./db";
import { getSession } from "./auth";
import { splitChapters } from "./chapters";
import { Material } from "@/models/Material";
import { User } from "@/models/User";

/**
 * Materi yang dibagikan lewat tautan publik `/b/[token]` (tanpa login). Hanya bab yang dicentang pemilik
 * di popup "Bagikan" (`shared`, nomor mulai 0) dan flashcard bila diizinkan. 404 bila token salah.
 */
export const loadShared = cache(async (token: string) => {
  if (!/^[\w-]{12,40}$/.test(token)) notFound();
  await connectDB();
  const m = await Material.collection.findOne(
    { "share.token": token, status: "ready" },
    { projection: { title: 1, subject: 1, summary: 1, createdAt: 1, userId: 1, share: 1 } },
  );
  if (!m) notFound();
  const { intro, chapters } = splitChapters(m.summary ?? "");
  const shared = [...new Set<number>(m.share.chapters ?? [])].filter((i) => chapters[i]).sort((a, b) => a - b);
  const owner = await User.findById(m.userId).select("name").lean();
  return {
    id: String(m._id),
    ownerId: String(m.userId),
    owner: owner?.name ?? "",
    title: String(m.title ?? ""),
    subject: String(m.subject ?? ""),
    createdAt: new Date(m.createdAt),
    intro,
    chapters,
    shared,
    flashcards: !!m.share.flashcards,
  };
});

/** Hitung satu kali dilihat (kunjungan pemilik sendiri tidak dihitung). */
export async function countView(shared: { id: string; ownerId: string }) {
  const session = await getSession();
  if (session?.userId === shared.ownerId) return;
  await Material.collection.updateOne({ _id: new Types.ObjectId(shared.id) }, { $inc: { "share.views": 1 } });
}
