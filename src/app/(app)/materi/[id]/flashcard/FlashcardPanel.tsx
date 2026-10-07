"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleCheck, Flame, Layers, Pencil, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { Button, ErrorText, IconChip, Label } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dropdown } from "@/components/Dropdown";
import { Modal, ModalActions } from "@/components/Modal";
import { FlashcardReview, FlipCard } from "@/components/FlashcardReview";
import { MathText } from "@/components/MathText";
import type { Deck, DeckCard } from "@/lib/flashcards";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Tab = "belajar" | "semua" | "kelola";
const TABS: { key: Tab; label: string }[] = [
  { key: "belajar", label: "Belajar" },
  { key: "semua", label: "Semua Kartu" },
  { key: "kelola", label: "Kelola" },
];
const COUNTS = ["10", "15", "20", "30"].map((n) => ({ value: n, label: `${n} kartu` }));

/** Kartu besar dengan alas "3D" warna garis (seperti pelajarin.ai). */
const box = "rounded-3xl border-2 border-line bg-card shadow-[0_4px_0_var(--line)]";
const field =
  "w-full rounded-2xl border-2 border-line bg-paper/60 px-4 text-[16px] text-ink outline-none transition-colors placeholder:text-muted focus:border-primary sm:text-sm";
const dropdown = "h-12 rounded-2xl border-2 border-line bg-paper/60 px-4 text-sm";
const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors pointer-coarse:size-[44px]";

const sameTopic = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Halaman Flashcards materi seperti pelajarin.ai: tab Belajar (kartu jatuh tempo, SM-2),
 * Semua Kartu (statistik + telusuri kartu satu per satu) dan Kelola (tambah/ubah/hapus, dikelompokkan per bab).
 */
export function FlashcardPanel({ id, chapters, deck }: { id: string; chapters: string[]; deck: Deck }) {
  const router = useRouter();
  const [data, setData] = useState(deck);
  const [synced, setSynced] = useState(deck);
  if (deck !== synced) {
    // Data baru dari server (router.refresh) menggantikan salinan lokal
    setSynced(deck);
    setData(deck);
  }
  const [tab, setTab] = useState<Tab>("belajar");
  const [session, setSession] = useState<DeckCard[] | null>(null);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [editing, setEditing] = useState<DeckCard | "new" | null>(null);
  const [deleting, setDeleting] = useState<DeckCard | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  // Urutan mengikuti urutan bab; kartu tanpa bab di akhir
  const cards = useMemo(() => {
    const rank = (c: DeckCard) => {
      const i = c.topic ? chapters.findIndex((t) => sameTopic(t, c.topic)) : -1;
      return i < 0 ? chapters.length : i;
    };
    return data.cards.map((c, i) => ({ c, i })).sort((a, b) => rank(a.c) - rank(b.c) || a.i - b.i).map((x) => x.c);
  }, [data.cards, chapters]);
  const due = cards.filter((c) => c.due);
  const index = Math.min(pos, Math.max(cards.length - 1, 0));
  const modalOpen = !!editing || !!deleting || regenerating;

  function go(next: number) {
    setPos(Math.min(Math.max(next, 0), cards.length - 1));
    setFlipped(false);
  }

  // ← / → untuk pindah kartu di tab Semua Kartu
  const total = cards.length;
  useEffect(() => {
    if (tab !== "semua" || modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      setPos((p) => Math.min(Math.max(p + (e.key === "ArrowRight" ? 1 : -1), 0), total - 1));
      setFlipped(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, modalOpen, total]);

  function replaceDeck(next: Deck) {
    setData(next);
    setPos(0);
    setFlipped(false);
  }

  function endSession() {
    setSession(null);
    router.refresh();
  }

  function saved(card: DeckCard) {
    setData((d) => ({
      ...d,
      cards: d.cards.some((c) => c.id === card.id) ? d.cards.map((c) => (c.id === card.id ? card : c)) : [...d.cards, card],
    }));
    setEditing(null);
  }

  async function remove(card: DeckCard) {
    await api(`/api/flashcards/${card.id}`, { method: "DELETE" });
    setData((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== card.id) }));
    setDeleting(null);
  }

  const stats = [
    { label: "Total", value: cards.length, tone: "primary" as const, icon: <Layers /> },
    { label: "Tertunggak", value: due.length, tone: "sun" as const, icon: <Flame /> },
    { label: "Baru", value: cards.filter((c) => c.isNew).length, tone: "info" as const, icon: <Sparkles /> },
    { label: "Dikuasai", value: cards.filter((c) => c.mastered).length, tone: "success" as const, icon: <CircleCheck /> },
  ];

  const grouped = cards.some((c) => c.topic);
  const groups: { title: string; cards: DeckCard[] }[] = [];
  for (const c of cards) {
    const title = c.topic || "Tanpa bab";
    const g = groups.find((x) => sameTopic(x.title, title));
    if (g) g.cards.push(c);
    else groups.push({ title, cards: [c] });
  }

  return (
    <>
      <div role="tablist" aria-label="Mode flashcard" className="mb-6 flex w-full rounded-full border-2 border-line bg-card p-1 sm:inline-flex sm:w-auto dark:bg-raised">
        {TABS.map((t) => {
          const on = tab === t.key;
          return (
            <button
              key={t.key}
              id={`fc-tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="fc-panel"
              onClick={() => setTab(t.key)}
              className={cn(
                "flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-sm font-semibold transition-colors sm:h-9 sm:flex-none sm:px-4 pointer-coarse:h-[44px]",
                on ? "bg-raised text-ink dark:bg-paper" : "text-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.key === "belajar" && due.length > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sun-soft px-1 text-[11px] font-bold tabular-nums text-sun">{due.length}</span>
              )}
            </button>
          );
        })}
      </div>

      <div id="fc-panel" role="tabpanel" aria-labelledby={`fc-tab-${tab}`}>
        {/* ---------- Belajar ---------- */}
        {tab === "belajar" &&
          (session ? (
            <div className="fade-up">
              <button
                type="button"
                onClick={endSession}
                className="-ml-2 mb-3 inline-flex h-9 items-center gap-2 rounded-full px-2 text-sm font-semibold text-muted transition-colors hover:text-ink pointer-coarse:h-[44px]"
              >
                <ArrowLeft className="size-4" /> Selesai belajar
              </button>
              <FlashcardReview cards={session} onFinish={endSession} />
            </div>
          ) : cards.length === 0 ? (
            <EmptyDeck id={id} onDone={replaceDeck} />
          ) : due.length > 0 ? (
            <div className={cn(box, "fade-up flex flex-col items-center px-5 py-8 text-center sm:px-6 sm:py-12")}>
              <span className="pop-in grid size-16 place-items-center rounded-2xl bg-sun-soft text-sun">
                <Flame className="flicker size-7" />
              </span>
              <h2 className="mt-5 text-[22px] font-bold sm:text-2xl">{due.length} kartu jatuh tempo</h2>
              <p className="mt-1 text-muted">Ulas sekarang supaya tidak menumpuk.</p>
              <Button size="lg" className="mt-6 h-12 w-full px-8 text-[15px] sm:w-auto" onClick={() => setSession(due)}>
                <Flame className="size-[18px]" /> Mulai Belajar
              </Button>
            </div>
          ) : (
            <div className={cn(box, "fade-up flex flex-col items-center px-5 py-8 text-center sm:px-6 sm:py-12")}>
              <span className="pop-in grid size-16 place-items-center rounded-2xl bg-success-soft text-success">
                <CircleCheck className="size-7" />
              </span>
              <h2 className="mt-5 text-[22px] font-bold sm:text-2xl">Semua kartu sudah diulas</h2>
              <p className="mt-1 max-w-md text-muted">
                {data.nextDue ? `Kartu berikutnya jatuh tempo ${data.nextDue}.` : "Kartu akan muncul lagi tepat sebelum kamu lupa."}
              </p>
              <Button variant="secondary" size="lg" className="btn-3d-line mt-6 h-12 w-full border-2 sm:w-auto" onClick={() => setSession(cards)}>
                <Layers className="size-4" /> Latihan semua kartu
              </Button>
            </div>
          ))}

        {/* ---------- Semua Kartu ---------- */}
        {tab === "semua" &&
          (cards.length === 0 ? (
            <EmptyDeck id={id} onDone={replaceDeck} />
          ) : (
            <div className="fade-up">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.map((s) => (
                  <div key={s.label} className="lift-quiet rounded-3xl border-2 border-line bg-card p-4">
                    <IconChip tone={s.tone} className="size-9 [&_svg]:size-[18px]">{s.icon}</IconChip>
                    <p className="mt-3 text-2xl font-bold leading-none tabular-nums">{s.value}</p>
                    <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="mb-3 mt-6 flex items-center justify-between gap-3">
                <p className="text-sm font-semibold tabular-nums text-muted">
                  {index + 1} / {cards.length}
                </p>
                <button
                  type="button"
                  onClick={() => setRegenerating(true)}
                  className="btn-3d-line inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/50 pointer-coarse:h-[44px]"
                >
                  <RotateCcw className="size-4" /> Buat Ulang
                </button>
              </div>

              <FlipCard key={cards[index].id} front={cards[index].front} back={cards[index].back} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => go(index - 1)}
                  className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink transition-colors hover:bg-raised disabled:pointer-events-none disabled:text-muted disabled:opacity-60 pointer-coarse:h-[44px]"
                >
                  <ArrowLeft className="size-4" /> Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={index >= cards.length - 1}
                  onClick={() => go(index + 1)}
                  className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink transition-colors hover:bg-raised disabled:pointer-events-none disabled:text-muted disabled:opacity-60 pointer-coarse:h-[44px]"
                >
                  Selanjutnya <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          ))}

        {/* ---------- Kelola ---------- */}
        {tab === "kelola" && (
          <div className="fade-up">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted">{cards.length} kartu</p>
              <Button className="h-10 rounded-full px-4 pointer-coarse:h-[44px]" onClick={() => setEditing("new")}>
                <Plus className="size-4" strokeWidth={2.5} /> Tambah Kartu
              </Button>
            </div>
            {cards.length === 0 ? (
              <p className="rounded-3xl border-2 border-dashed border-line px-6 py-10 text-center text-sm text-muted">
                Belum ada kartu. Tulis sendiri lewat “Tambah Kartu”, atau buat dengan AI di tab Belajar.
              </p>
            ) : (
              groups.map((g) => (
                <section key={g.title} className="mt-6 first:mt-0">
                  {grouped && <h2 className="mb-2 px-1 font-sans text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{g.title}</h2>}
                  <ul className="space-y-2.5">
                    {g.cards.map((c) => (
                      <li key={c.id} className="lift-quiet flex items-start gap-1 rounded-2xl border-2 border-line bg-card py-3 pl-4 pr-2">
                        <div className="min-w-0 flex-1 py-0.5">
                          <p className="text-[15px] font-semibold [overflow-wrap:anywhere]">
                            <MathText text={c.front} />
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-sm text-muted [overflow-wrap:anywhere]">
                            <MathText text={c.back} />
                          </p>
                        </div>
                        <button type="button" onClick={() => setEditing(c)} aria-label={`Ubah kartu ${c.front}`} className={cn(iconBtn, "hover:text-ink")}>
                          <Pencil className="size-[18px]" strokeWidth={1.6} />
                        </button>
                        <button type="button" onClick={() => setDeleting(c)} aria-label={`Hapus kartu ${c.front}`} className={cn(iconBtn, "hover:text-danger")}>
                          <Trash2 className="size-[18px]" strokeWidth={1.6} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        )}
      </div>

      {editing && (
        <CardEditor
          materialId={id}
          chapters={chapters}
          card={editing === "new" ? undefined : editing}
          onSaved={saved}
          onClose={() => setEditing(null)}
        />
      )}
      {regenerating && (
        <RegenerateDialog
          id={id}
          total={cards.length}
          onDone={(next) => {
            replaceDeck(next);
            setRegenerating(false);
          }}
          onClose={() => setRegenerating(false)}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title="Hapus kartu ini?"
        message={<>Kartu <b className="text-ink">{deleting?.front}</b> akan dihapus permanen.</>}
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

/** Belum ada kartu: minta AI membuatnya. */
function EmptyDeck({ id, onDone }: { id: string; onDone: (deck: Deck) => void }) {
  const [count, setCount] = useState("15");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true);
    setError("");
    try {
      onDone(await api<Deck>(`/api/materials/${id}/flashcards`, { json: { count: Number(count) } }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className={cn(box, "fade-up flex flex-col items-center px-5 py-8 text-center sm:px-6 sm:py-12")}>
      <span className="pop-in grid size-16 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Layers className="size-7" />
      </span>
      <h2 className="mt-5 text-[22px] font-bold sm:text-2xl">Belum ada flashcard</h2>
      <p className="mt-1 max-w-md text-muted">AI membuat kartu tanya-jawab dari isi materi ini, dikelompokkan per bab.</p>
      <div className="mt-6 flex w-full max-w-sm flex-col gap-2.5 text-left sm:flex-row">
        <div className="sm:w-36">
          <Dropdown aria-label="Jumlah kartu" value={count} onChange={setCount} options={COUNTS} className="h-12 rounded-2xl border-2 border-line bg-card px-4 text-sm" />
        </div>
        <Button size="lg" className="h-12 w-full sm:w-auto sm:flex-1" loading={busy} onClick={generate}>
          {!busy && <Sparkles className="size-4" />} {busy ? "Membuat kartu…" : "Buat dengan AI"}
        </Button>
      </div>
      <div className="mt-4 w-full max-w-sm empty:hidden">
        <ErrorText>{error}</ErrorText>
      </div>
    </div>
  );
}

/** "Buat Ulang": ganti semua kartu dengan kartu baru dari AI. */
function RegenerateDialog({ id, total, onDone, onClose }: { id: string; total: number; onDone: (deck: Deck) => void; onClose: () => void }) {
  const nearest = COUNTS.reduce((a, b) => (Math.abs(Number(b.value) - total) < Math.abs(Number(a.value) - total) ? b : a)).value;
  const [count, setCount] = useState(nearest);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onDone(await api<Deck>(`/api/materials/${id}/flashcards`, { json: { count: Number(count), replace: true } }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Buat ulang flashcard?"
      description={`AI membuat kartu baru dari materi ini. ${total} kartu lama beserta progres hafalannya akan diganti.`}
      onClose={onClose}
      onSubmit={submit}
      locked={busy}
    >
      <div className="mt-5">
        <Label>Jumlah kartu</Label>
        <Dropdown aria-label="Jumlah kartu" value={count} onChange={setCount} options={COUNTS} className={dropdown} />
      </div>
      {error && <div className="mt-4"><ErrorText>{error}</ErrorText></div>}
      <ModalActions onCancel={onClose} disabled={busy}>
        <Button type="submit" size="lg" loading={busy}>
          {busy ? "Membuat kartu…" : "Buat Ulang"}
        </Button>
      </ModalActions>
    </Modal>
  );
}

/** Tambah / ubah kartu sendiri. */
function CardEditor({
  materialId, chapters, card, onSaved, onClose,
}: { materialId: string; chapters: string[]; card?: DeckCard; onSaved: (card: DeckCard) => void; onClose: () => void }) {
  const [front, setFront] = useState(card?.front ?? "");
  const [back, setBack] = useState(card?.back ?? "");
  const known = card?.topic ? chapters.find((t) => sameTopic(t, card.topic)) : "";
  const [topic, setTopic] = useState(known ?? card?.topic ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const topics = card?.topic && known === undefined ? [...chapters, card.topic] : chapters;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const json = { materialId, front, back, topic };
      const res = card
        ? await api<{ card: DeckCard }>(`/api/flashcards/${card.id}`, { method: "PATCH", json })
        : await api<{ card: DeckCard }>("/api/flashcards", { json });
      onSaved(res.card);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={card ? "Ubah Kartu" : "Tambah Kartu"}
      description={card ? undefined : "Tulis istilah atau pertanyaan di depan, lalu jawabannya di belakang."}
      onClose={onClose}
      onSubmit={submit}
      locked={busy}
    >
      <div className="mt-5 space-y-4">
        <div>
          <Label htmlFor="fc-front">Pertanyaan / istilah</Label>
          <input id="fc-front" value={front} onChange={(e) => setFront(e.target.value)} maxLength={500} required autoFocus autoComplete="off" className={cn(field, "h-12")} />
        </div>
        <div>
          <Label htmlFor="fc-back">Jawaban</Label>
          <textarea id="fc-back" value={back} onChange={(e) => setBack(e.target.value)} maxLength={3000} required rows={4} autoComplete="off" className={cn(field, "min-h-28 resize-y py-3 leading-relaxed")} />
        </div>
        {topics.length > 0 && (
          <div>
            <Label>Bab</Label>
            <Dropdown
              aria-label="Bab"
              value={topic}
              onChange={setTopic}
              options={[{ value: "", label: "Tanpa bab" }, ...topics.map((t) => ({ value: t, label: t }))]}
              className={dropdown}
            />
          </div>
        )}
        {error && <ErrorText>{error}</ErrorText>}
      </div>
      <ModalActions onCancel={onClose} disabled={busy}>
        <Button type="submit" size="lg" loading={busy} disabled={!front.trim() || !back.trim()}>
          {card ? "Simpan" : "Tambah"}
        </Button>
      </ModalActions>
    </Modal>
  );
}
