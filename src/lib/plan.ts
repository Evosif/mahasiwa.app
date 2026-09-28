import "server-only";
import type { Types } from "mongoose";
import { Flashcard } from "@/models/Flashcard";
import { Material } from "@/models/Material";
import { splitChapters } from "./chapters";
import { todayWIB } from "./xp";
import { countdown, type UpcomingExam } from "./courses";

export type PlanTask = {
  key: string;
  kind: "review" | "read" | "explain" | "start" | "exam" | "sheet";
  title: string;
  detail: string;
  minutes: number;
  href: string;
  done?: boolean;
};

/**
 * Rencana belajar hari ini (tanpa AI) supaya mahasiswa tidak bingung mulai dari mana. Urutannya mengikuti riset belajar:
 * 1. Ulang kartu jatuh tempo (spaced repetition): pemanasan dengan mengingat, tepat sebelum lupa.
 * 2. Satu bab baru dari materi yang sedang dipelajari (sedikit tapi rutin, bukan sistem kebut semalam).
 * 3. Jelaskan bab yang sudah dibaca dengan kata-kata sendiri (Teknik Feynman): menguji pemahaman, bukan hafalan.
 * Bila ada ujian ≤ 14 hari (tanggal diatur di Mata Kuliah), materi mata kuliah itu diprioritaskan; ≤ 7 hari ditambah
 * latihan soal ujian, ≤ 2 hari ditambah Ringkasan Kilat.
 */
export async function todayPlan(userId: Types.ObjectId | string, dailyMinutes?: number | null, exam?: UpcomingExam | null) {
  const since = new Date(`${todayWIB()}T00:00:00+07:00`);
  const mine = { userId, kind: { $ne: "vocab" as const } };
  const [due, reviewedToday, materials] = await Promise.all([
    Flashcard.countDocuments({ ...mine, dueAt: { $lte: new Date() } }),
    Flashcard.countDocuments({ ...mine, reviewedAt: { $gte: since } }),
    Material.find({ userId, status: "ready" }).sort({ createdAt: -1 }).limit(30).select("title subject summary readChapters").lean(),
  ]);

  const tasks: PlanTask[] = [];
  if (due > 0) {
    tasks.push({
      key: "review",
      kind: "review",
      title: `Ulang ${due} kartu yang mulai terlupa`,
      detail: "Diulang tepat sebelum lupa supaya masuk ingatan jangka panjang.",
      minutes: Math.min(15, Math.max(2, Math.ceil(due * 0.3))),
      href: "/flashcard",
    });
  } else if (reviewedToday > 0) {
    tasks.push({ key: "review", kind: "review", title: "Kartu hari ini beres", detail: `${reviewedToday} kartu sudah kamu ulang hari ini.`, minutes: 0, href: "/flashcard", done: true });
  }

  const all = materials.map((m) => ({ m, chapters: splitChapters(m.summary ?? "").chapters, read: m.readChapters ?? [] }));
  // Ujian dekat: materi mata kuliah itu didahulukan
  const soon = exam && exam.days <= 14 ? exam : null;
  const ofExam = soon ? all.filter((x) => (x.m.subject ?? "").trim().toLowerCase() === soon.name.trim().toLowerCase()) : [];
  const list = ofExam.length ? [...ofExam, ...all.filter((x) => !ofExam.includes(x))] : all;
  if (soon && ofExam.length && soon.days <= 7) {
    const target = ofExam[0].m;
    tasks.push({
      key: "exam",
      kind: "exam",
      title: `${soon.label} ${soon.name} ${countdown(soon.days)}: latihan soal ujian`,
      detail: "Jawab soal yang mungkin keluar, lalu lihat masukan dosen AI.",
      minutes: 15,
      href: `/materi/${target._id}/prediksi`,
    });
    if (soon.days <= 2) {
      tasks.push({
        key: "sheet",
        kind: "sheet",
        title: `Baca Ringkasan Kilat: ${target.title}`,
        detail: "Inti tiap bab, rumus, dan jebakan dalam satu halaman.",
        minutes: 10,
        href: `/materi/${target._id}/ringkasan`,
      });
    }
  }
  // Materi yang sedang dipelajari: sudah mulai dibaca tapi belum selesai; kalau tidak ada, materi terbaru yang belum selesai.
  const unfinished = (x: (typeof list)[number]) => x.chapters.length > 0 && x.read.length < x.chapters.length;
  const current = (ofExam.length ? ofExam.find(unfinished) : undefined) ?? list.find((x) => x.read.length > 0 && unfinished(x)) ?? list.find(unfinished);
  if (current) {
    const k = current.chapters.findIndex((_, i) => !current.read.includes(i));
    const words = current.chapters[k].body.split(/\s+/).length;
    tasks.push({
      key: "read",
      kind: "read",
      title: `Baca Bab ${k + 1}: ${current.chapters[k].title}`,
      detail: current.m.title,
      minutes: Math.min(20, Math.max(3, Math.round(words / 180))),
      href: `/materi/${current.m._id}/bab/${k + 1}`,
    });
  }

  // Bab terakhir yang ditandai selesai dibaca ($addToSet menambah di akhir daftar)
  const recall = list.find((x) => x.read.length > 0);
  const j = recall?.read[recall.read.length - 1];
  const ch = recall && j !== undefined ? recall.chapters[j] : undefined;
  if (recall && j !== undefined && ch) {
    tasks.push({
      key: "explain",
      kind: "explain",
      title: `Jelaskan dengan kata-katamu: ${ch.title}`,
      detail: "Kalau bisa menjelaskan dengan sederhana, berarti kamu paham.",
      minutes: 5,
      href: `/materi/${recall.m._id}/bab/${j + 1}#jelaskan`,
    });
  }

  if (!materials.length) {
    tasks.push({
      key: "start",
      kind: "start",
      title: "Unggah materi pertamamu",
      detail: "PDF, slide, foto papan tulis, atau video YouTube. AI menyusunnya jadi bab yang enak dibaca.",
      minutes: 2,
      href: "",
    });
  }

  return { tasks, minutes: tasks.reduce((a, t) => a + (t.done ? 0 : t.minutes), 0), target: dailyMinutes || 30 };
}
