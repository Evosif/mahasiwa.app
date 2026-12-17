import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { splitChapters } from "@/lib/chapters";
import { Material } from "@/models/Material";

type Share = { token: string; chapters: number[]; flashcards: boolean; views: number };

const view = (s: Partial<Share>): Share => ({
  token: s.token ?? "",
  chapters: s.chapters ?? [],
  flashcards: !!s.flashcards,
  views: s.views ?? 0,
});

/** Status "Bagikan" materi. Token tautan dibuat saat pertama dibuka (belum ada yang terlihat publik sampai dicentang). */
export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const filter = { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) };
  const m = await Material.collection.findOne(filter, { projection: { share: 1 } });
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  if (m.share?.token) return NextResponse.json(view(m.share));
  const share: Share = { token: randomBytes(12).toString("base64url"), chapters: [], flashcards: false, views: 0 };
  // Hanya isi bila belum ada token: dua tab yang dibuka bersamaan mendapat token yang sama.
  await Material.collection.updateOne({ ...filter, "share.token": { $exists: false } }, { $set: { share } });
  const latest = await Material.collection.findOne(filter, { projection: { share: 1 } });
  return NextResponse.json(view(latest?.share ?? share));
});

/** Ubah bagian yang dibagikan: `{ chapters?: number[], flashcards?: boolean }`. */
export const PATCH = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const filter = { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId), "share.token": { $exists: true } };
  const m = await Material.collection.findOne(filter, { projection: { summary: 1 } });
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  const $set: Record<string, unknown> = {};
  if (Array.isArray(body.chapters)) {
    const total = splitChapters(m.summary ?? "").chapters.length;
    $set["share.chapters"] = [...new Set<number>(body.chapters)].filter((i) => Number.isInteger(i) && i >= 0 && i < total).sort((a, b) => a - b);
  }
  if (typeof body.flashcards === "boolean") $set["share.flashcards"] = body.flashcards;
  if (Object.keys($set).length) await Material.collection.updateOne(filter, { $set });
  return NextResponse.json({ ok: true });
});
