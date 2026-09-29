import "server-only";
import { Types } from "mongoose";
import { Flashcard } from "@/models/Flashcard";

/** Satu kartu untuk halaman Flashcards materi (tab Belajar / Semua Kartu / Kelola). */
export type DeckCard = {
  id: string;
  front: string;
  back: string;
  /** Judul bab; "" bila tidak terkait bab mana pun. */
  topic: string;
  due: boolean;
  isNew: boolean;
  mastered: boolean;
  /** Keadaan pengulangan berjarak (untuk label jarak di tombol Lupa/Sulit/Bisa/Mudah). */
  srs: { ease: number; interval: number; repetitions: number };
};

export type Deck = {
  cards: DeckCard[];
  /** Kapan kartu berikutnya jatuh tempo (mis. "besok"), untuk tab Belajar saat tidak ada yang jatuh tempo. */
  nextDue: string;
};

export const MASTERED_DAYS = 21; // seperti Anki: interval ≥ 3 minggu dianggap sudah dikuasai

/** Kartu belajar saja: kartu kosakata English Lab lama (`kind: "vocab"`) dibiarkan di DB tapi tidak dipakai lagi. */
export const STUDY_CARDS = { kind: { $ne: "vocab" as const } };

type Doc = {
  _id: unknown;
  front?: string | null;
  back?: string | null;
  topic?: string | null;
  dueAt?: Date | null;
  interval?: number | null;
  repetitions?: number | null;
  ease?: number | null;
  reviewedAt?: Date | null;
};

export function toDeckCard(c: Doc, now = Date.now()): DeckCard {
  return {
    id: String(c._id),
    front: c.front ?? "",
    back: c.back ?? "",
    topic: c.topic ?? "",
    due: !c.dueAt || c.dueAt.getTime() <= now,
    isNew: !c.reviewedAt && !c.repetitions,
    mastered: (c.interval ?? 0) >= MASTERED_DAYS,
    srs: { ease: c.ease ?? 2.5, interval: c.interval ?? 0, repetitions: c.repetitions ?? 0 },
  };
}

function relative(ms: number) {
  const min = Math.ceil(ms / 60_000);
  if (min < 60) return `${min} menit lagi`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} jam lagi`;
  const days = Math.round(hours / 24);
  return days === 1 ? "besok" : `${days} hari lagi`;
}

export async function loadDeck(materialId: string, userId: string | Types.ObjectId): Promise<Deck> {
  const now = Date.now();
  const docs = await Flashcard.find({ materialId, userId, ...STUDY_CARDS })
    .select("front back topic dueAt interval repetitions ease reviewedAt")
    .sort({ createdAt: 1 })
    .lean();
  const later = docs.map((c) => c.dueAt?.getTime() ?? 0).filter((t) => t > now);
  return {
    cards: docs.map((c) => toDeckCard(c, now)),
    nextDue: later.length ? relative(Math.min(...later) - now) : "",
  };
}
