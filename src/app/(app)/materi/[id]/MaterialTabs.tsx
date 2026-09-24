"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookText, Brain, ClipboardCheck, Download, Layers, Presentation, Settings, Sparkles, Trash2,
} from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorText, Label, Select } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ChatBox, type Msg } from "@/components/ChatBox";
import { FlashcardReview } from "@/components/FlashcardReview";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Props = {
  material: {
    id: string;
    title: string;
    subject: string;
    summary: string;
    keyTerms: { term: string; definition: string }[];
    predictions: { question: string; type: string; answer: string; reason: string }[];
    hasFile: boolean;
  };
  cards: { id: string; front: string; back: string; due: boolean }[];
  quizzes: { id: string; title: string; difficulty: string; count: number; best: number | null; attempts: number }[];
  thread: { id: string; messages: Msg[] } | null;
};

const tabs = [
  { key: "ringkasan", label: "Ringkasan", icon: BookText },
  { key: "flashcard", label: "Flashcard", icon: Layers },
  { key: "kuis", label: "Kuis", icon: ClipboardCheck },
  { key: "tutor", label: "AI Tutor", icon: Brain },
  { key: "prediksi", label: "Prediksi Soal", icon: Sparkles },
  { key: "pengaturan", label: "Pengaturan", icon: Settings },
] as const;

type Tab = (typeof tabs)[number]["key"];

export function MaterialTabs(props: Props & { initialTab?: string }) {
  const [tab, setTab] = useState<Tab>(tabs.some((t) => t.key === props.initialTab) ? (props.initialTab as Tab) : "ringkasan");
  return (
    <>
      <div className="mb-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-card p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
              tab === t.key ? "bg-primary text-on-primary" : "text-muted hover:bg-raised hover:text-ink",
            )}
          >
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === "ringkasan" && <SummaryTab {...props} />}
      {tab === "flashcard" && <FlashcardTab {...props} />}
      {tab === "kuis" && <QuizTab {...props} />}
      {tab === "tutor" && (
        <ChatBox
          kind="tutor"
          materialId={props.material.id}
          threadId={props.thread?.id}
          initialMessages={props.thread?.messages}
          className="h-[70vh]"
          suggestions={[
            "Jelaskan inti materi ini dengan bahasa sederhana",
            "Apa konsep yang paling sering keluar di ujian?",
            "Beri aku 3 contoh penerapan dari materi ini",
          ]}
        />
      )}
      {tab === "prediksi" && <PredictionTab {...props} />}
      {tab === "pengaturan" && <SettingsTab {...props} />}
    </>
  );
}

function SummaryTab({ material }: Props) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="p-6 sm:p-8">
        <Markdown>{material.summary}</Markdown>
      </Card>
      <div className="space-y-4">
        <Card>
          <h3 className="mb-3 font-bold">Istilah penting</h3>
          {material.keyTerms.length === 0 ? (
            <p className="text-sm text-muted">Tidak ada.</p>
          ) : (
            <dl className="space-y-3">
              {material.keyTerms.map((k) => (
                <div key={k.term}>
                  <dt className="text-sm font-semibold text-primary">{k.term}</dt>
                  <dd className="text-sm text-muted">{k.definition}</dd>
                </div>
              ))}
            </dl>
          )}
        </Card>
        <Link
          href={`/presentasi?materialId=${material.id}`}
          className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 text-sm font-semibold hover:border-primary/50"
        >
          <Presentation className="size-5 text-primary" /> Buat presentasi dari materi ini
        </Link>
      </div>
    </div>
  );
}

function FlashcardTab({ material, cards }: Props) {
  const router = useRouter();
  const [count, setCount] = useState("15");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"due" | "all" | null>(null);
  const due = cards.filter((c) => c.due);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      await api(`/api/materials/${material.id}/flashcards`, { json: { count: Number(count) } });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (mode) {
    const list = mode === "due" ? due : cards;
    return (
      <div className="mx-auto max-w-xl">
        <Button variant="ghost" className="mb-3" onClick={() => { setMode(null); router.refresh(); }}>
          ← Kembali
        </Button>
        <FlashcardReview cards={list.map((c) => ({ ...c, source: material.title }))} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-end gap-3">
        <div>
          <Label>Jumlah kartu baru</Label>
          <Select value={count} onChange={(e) => setCount(e.target.value)} className="w-32">
            {[10, 15, 20, 30].map((n) => <option key={n} value={n}>{n} kartu</option>)}
          </Select>
        </div>
        <Button onClick={generate} loading={loading}>
          <Sparkles className="size-4" /> {loading ? "Membuat kartu…" : "Buat flashcard dengan AI"}
        </Button>
        {cards.length > 0 && (
          <>
            <Button variant="secondary" disabled={due.length === 0} onClick={() => setMode("due")}>
              Review jatuh tempo ({due.length})
            </Button>
            <Button variant="secondary" onClick={() => setMode("all")}>Latihan semua ({cards.length})</Button>
          </>
        )}
        <div className="w-full"><ErrorText>{error}</ErrorText></div>
      </Card>
      {cards.length === 0 ? (
        <EmptyState icon={<Layers className="size-10" />} title="Belum ada flashcard">
          Buat flashcard otomatis dari materi ini.
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <Card key={c.id} className="p-4">
              <p className="text-sm font-semibold">{c.front}</p>
              <p className="mt-2 text-sm text-muted">{c.back}</p>
              {c.due && <Badge className="mt-3">Jatuh tempo</Badge>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function QuizTab({ material, quizzes }: Props) {
  const router = useRouter();
  const [count, setCount] = useState("10");
  const [difficulty, setDifficulty] = useState("sedang");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>(`/api/materials/${material.id}/quiz`, {
        json: { count: Number(count), difficulty },
      });
      router.push(`/kuis/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-end gap-3">
        <div>
          <Label>Jumlah soal</Label>
          <Select value={count} onChange={(e) => setCount(e.target.value)} className="w-32">
            {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} soal</option>)}
          </Select>
        </div>
        <div>
          <Label>Tingkat kesulitan</Label>
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-36">
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </Select>
        </div>
        <Button onClick={generate} loading={loading}>
          <Sparkles className="size-4" /> {loading ? "Menyusun soal…" : "Buat kuis baru"}
        </Button>
        <div className="w-full"><ErrorText>{error}</ErrorText></div>
      </Card>
      {quizzes.length === 0 ? (
        <EmptyState icon={<ClipboardCheck className="size-10" />} title="Belum ada kuis">
          Buat kuis pilihan ganda untuk menguji pemahamanmu.
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {quizzes.map((q) => (
            <Link key={q.id} href={`/kuis/${q.id}`} className="rounded-2xl border bg-card p-4 hover:border-primary/50">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{q.count} soal</p>
                <Badge className="capitalize">{q.difficulty}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted">
                {q.attempts === 0 ? "Belum dikerjakan" : `Skor terbaik ${q.best}/${q.count} · ${q.attempts}× dikerjakan`}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function PredictionTab({ material }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      await api(`/api/materials/${material.id}/predictions`, { method: "POST" });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          AI memprediksi soal esai yang mungkin keluar di UTS/UAS. Coba jawab sendiri dulu sebelum membuka kunci jawaban.
        </p>
        <Button onClick={generate} loading={loading}>
          <Sparkles className="size-4" /> {material.predictions.length ? "Buat ulang prediksi" : "Prediksi soal ujian"}
        </Button>
        <div className="w-full"><ErrorText>{error}</ErrorText></div>
      </Card>
      {material.predictions.map((p, i) => (
        <Card key={i}>
          <div className="flex items-start gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <Badge className="mb-2 capitalize">{p.type}</Badge>
              <p className="font-semibold">{p.question}</p>
              <p className="mt-1 text-xs text-muted">💡 {p.reason}</p>
              <Button variant="secondary" className="mt-3" onClick={() => setOpen(open === i ? null : i)}>
                {open === i ? "Sembunyikan jawaban" : "Lihat kunci jawaban"}
              </Button>
              {open === i && (
                <div className="mt-3 rounded-xl bg-paper p-4">
                  <Markdown className="prose-sm">{p.answer}</Markdown>
                </div>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function SettingsTab({ material }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm("Hapus materi ini beserta flashcard, kuis, dan riwayat tutor-nya?")) return;
    setBusy(true);
    await api(`/api/materials/${material.id}`, { method: "DELETE" });
    router.push("/materi");
    router.refresh();
  }

  return (
    <div className="max-w-2xl space-y-4">
      <SubjectEditor id={material.id} subject={material.subject} />
      {material.hasFile && (
        <Card>
          <h3 className="font-bold">File asli</h3>
          <a href={`/api/files/${material.id}`} target="_blank" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <Download className="size-4" /> Buka / unduh file
          </a>
        </Card>
      )}
      <Card className="border-danger/40">
        <h3 className="font-bold text-danger">Hapus materi</h3>
        <p className="mt-1 text-sm text-muted">Tindakan ini tidak bisa dibatalkan.</p>
        <Button variant="danger" className="mt-3" loading={busy} onClick={remove}>
          <Trash2 className="size-4" /> Hapus
        </Button>
      </Card>
    </div>
  );
}

function SubjectEditor({ id, subject }: { id: string; subject: string }) {
  const router = useRouter();
  const [value, setValue] = useState(subject);
  const [saving, setSaving] = useState(false);
  return (
    <Card>
      <h3 className="font-bold">Mata kuliah</h3>
      <p className="mt-1 text-sm text-muted">Materi dikelompokkan berdasarkan mata kuliah di halaman Mata Kuliah.</p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          await api(`/api/materials/${id}`, { method: "PATCH", json: { subject: value } });
          setSaving(false);
          router.refresh();
        }}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Contoh: Pengantar Ekonomi"
          className="w-full rounded-xl border border-line bg-card px-4 py-2.5 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" loading={saving} disabled={value === subject}>
          Simpan
        </Button>
      </form>
    </Card>
  );
}
