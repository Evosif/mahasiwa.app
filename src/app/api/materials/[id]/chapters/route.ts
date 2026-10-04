import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { chapterTitle, joinChapters, splitChapters, type Chapter } from "@/lib/chapters";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";
import { MindMap } from "@/models/MindMap";
import { Quiz } from "@/models/Quiz";

const MAX_CHAPTERS = 80;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Susun ulang daftar bab (mode "Ubah" di halaman materi): urutan baru, ganti judul, hapus, tambah bab kosong.
 * Body: `{ chapters: [{ from: nomor bab lama | null (bab baru), title }] }`; bab lama yang tidak disebut = dihapus.
 * Data yang memakai nomor bab (progres baca, penjelasan, mind map, bab yang dibagikan, bab sumber kuis) ikut dipindahkan,
 * dan judul lama di flashcard/prediksi ikut diganti.
 */
export const PUT = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => null);
  const list: unknown[] | null = Array.isArray(body?.chapters) ? body.chapters : null;
  if (!list?.length) return jsonError("Minimal harus ada satu bab");
  if (list.length > MAX_CHAPTERS) return jsonError(`Maksimal ${MAX_CHAPTERS} bab`);

  // Lewat driver: field `share`/`explainedChapters` bisa belum dikenal schema server dev yang lama
  const _id = new Types.ObjectId(id);
  const userId = new Types.ObjectId(session.userId);
  const raw = await Material.collection.findOne(
    { _id, userId, status: "ready" },
    { projection: { summary: 1, readChapters: 1, explainedChapters: 1, share: 1, predictions: 1 } },
  );
  if (!raw) return jsonError("Materi tidak ditemukan", 404);
  const { intro, chapters } = splitChapters(raw.summary ?? "");

  const next: Chapter[] = [];
  const moved = new Map<number, number>(); // nomor lama → nomor baru
  const renamed: [string, string][] = [];
  for (const item of list as { from?: unknown; title?: unknown }[]) {
    const title = chapterTitle(typeof item?.title === "string" ? item.title.replace(/\s+/g, " ") : "").trim().slice(0, 150);
    if (!title) return jsonError("Judul bab tidak boleh kosong");
    if (item.from === null || item.from === undefined) {
      next.push({ title, body: "" });
      continue;
    }
    const from = item.from as number;
    if (!Number.isInteger(from) || !chapters[from] || moved.has(from)) return jsonError("Daftar bab sudah berubah. Muat ulang halaman lalu coba lagi.", 409);
    moved.set(from, next.length);
    if (title !== chapters[from].title) renamed.push([chapters[from].title, title]);
    next.push({ title, body: chapters[from].body });
  }

  const remap = (xs: unknown) =>
    [...new Set(((Array.isArray(xs) ? xs : []) as number[]).map((x) => moved.get(x)).filter((x): x is number => x !== undefined))].sort((a, b) => a - b);
  const $set: Record<string, unknown> = {
    summary: joinChapters(intro, next),
    readChapters: remap(raw.readChapters),
    explainedChapters: remap(raw.explainedChapters),
    updatedAt: new Date(),
  };
  if (raw.share?.token) {
    const sharedBefore = new Set<number>(raw.share.chapters ?? []);
    // Semua bab sedang dibagikan → bab baru ikut dibagikan
    const all = chapters.length > 0 && chapters.every((_, i) => sharedBefore.has(i));
    $set["share.chapters"] = all ? next.map((_, i) => i) : remap(raw.share.chapters);
  }
  const rename = (title: string) => renamed.find(([old]) => same(old, title))?.[1];
  if (renamed.length && Array.isArray(raw.predictions) && raw.predictions.some((p) => p?.chapter && rename(p.chapter))) {
    $set.predictions = raw.predictions.map((p) => (p?.chapter && rename(p.chapter) ? { ...p, chapter: rename(p.chapter) } : p));
  }
  // Hanya bila catatan belum berubah sejak dibaca (mis. bab yang sedang disimpan dari tab lain), supaya tidak tertimpa
  const res = await Material.collection.updateOne({ _id, userId, summary: raw.summary }, { $set });
  if (!res.matchedCount) return jsonError("Catatan baru saja berubah. Coba lagi.", 409);

  // Mind map tersimpan per nomor bab: pindahkan, buang milik bab yang dihapus
  const maps = await MindMap.find({ materialId: id, userId: session.userId }).lean();
  if (maps.some((mm) => moved.get(mm.chapter) !== mm.chapter)) {
    await MindMap.deleteMany({ materialId: id, userId: session.userId });
    const keep = maps
      .filter((mm) => moved.has(mm.chapter))
      .map((mm) => ({ userId: mm.userId, materialId: mm.materialId, chapter: moved.get(mm.chapter)!, hash: mm.hash, tree: mm.tree }));
    if (keep.length) await MindMap.insertMany(keep);
  }

  // Kuis menyimpan nomor bab sumber (pilihan bab & "Baca Bab n" di pembahasan): ikut dipindahkan, bab terhapus dilepas
  if (chapters.some((_, i) => moved.get(i) !== i)) {
    type StoredQuestion = { chapter?: unknown } & Record<string, unknown>;
    const quizzes = await Quiz.collection.find({ materialId: _id, userId }, { projection: { chapters: 1, questions: 1 } }).toArray();
    const ops = quizzes.map((q) => ({
      updateOne: {
        filter: { _id: q._id },
        update: {
          $set: {
            chapters: remap(q.chapters),
            questions: ((q.questions ?? []) as StoredQuestion[]).map(({ chapter, ...rest }) => {
              const to = typeof chapter === "number" ? moved.get(chapter) : undefined;
              return to === undefined ? rest : { ...rest, chapter: to };
            }),
          },
        },
      },
    }));
    if (ops.length) await Quiz.collection.bulkWrite(ops);
  }

  // Flashcard dikelompokkan per judul bab
  if (renamed.length) {
    const cards = await Flashcard.find({ materialId: id, userId: session.userId, topic: { $exists: true, $ne: "" } }).select("topic").lean();
    const ops = cards
      .map((c) => ({ c, topic: rename(c.topic ?? "") }))
      .filter((x): x is { c: (typeof cards)[number]; topic: string } => !!x.topic)
      .map(({ c, topic }) => ({ updateOne: { filter: { _id: c._id }, update: { $set: { topic } } } }));
    if (ops.length) await Flashcard.bulkWrite(ops);
  }

  return NextResponse.json({ ok: true, count: next.length });
});
