"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorText, Textarea } from "@/components/ui";
import { SpeakButton } from "@/components/Speak";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Item = {
  id: string;
  word: string;
  pos: string;
  ipa: string;
  meaning: string;
  definition: string;
  example: string;
  exampleId: string;
  synonyms: string[];
  level: string;
  mastered: boolean;
};

export function VocabManager({ items }: { items: Item[] }) {
  const router = useRouter();
  const [words, setWords] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? items.filter((i) => i.word.toLowerCase().includes(s) || i.meaning.toLowerCase().includes(s)) : items;
  }, [items, q]);

  async function add() {
    if (!words.trim()) return;
    setLoading(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ added: number; skipped: number }>("/api/vocab", { json: { words } });
      setMsg(`${r.added} kata ditambahkan${r.skipped ? ` · ${r.skipped} sudah ada` : ""}.`);
      setWords("");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function remove(id: string) {
    await api(`/api/flashcards/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card className="h-fit space-y-3 lg:sticky lg:top-8">
        <p className="text-lg font-semibold">Tambah kata</p>
        <Textarea
          rows={5}
          value={words}
          onChange={(e) => setWords(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) add();
          }}
          placeholder={"scaffolding\nfeedback\ncomprehensible input, take for granted"}
        />
        <p className="text-xs text-muted">Pisahkan dengan baris baru atau koma · maks 25 kata · Ctrl+Enter</p>
        <ErrorText>{error}</ErrorText>
        {msg && <p className="text-sm text-primary">{msg}</p>}
        <Button onClick={add} loading={loading} className="w-full">
          <Plus className="size-4" /> {loading ? "Mengisi kamus…" : "Tambahkan"}
        </Button>
        <p className="border-t border-line pt-3 text-xs text-muted">
          Tip: buka materi berbahasa Inggris lalu klik <b>Ambil kosakata</b> untuk mengisi otomatis dari bacaan.
        </p>
      </Card>

      <div>
        <div className="mb-4 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kata atau arti…"
              className="w-full rounded-2xl border border-line bg-card py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <span className="shrink-0 text-sm text-muted">{items.length} kata</span>
        </div>

        {list.length === 0 ? (
          <EmptyState icon={<span className="text-4xl">Aa</span>} title={items.length ? "Tidak ditemukan" : "Belum ada kosakata"}>
            Tambahkan kata pertamamu di samping.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
            {list.map((v) => (
              <li key={v.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setOpen(open === v.id ? null : v.id)}
                  onKeyDown={(e) => e.key === "Enter" && setOpen(open === v.id ? null : v.id)}
                  className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-raised"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-lg font-semibold">{v.word}</span>
                      <span className="font-mono text-xs text-muted">{v.ipa}</span>
                      <span className="text-xs italic text-accent">{v.pos}</span>
                    </p>
                    <p className="truncate text-sm text-muted">{v.meaning}</p>
                  </div>
                  {v.mastered && <Badge>dikuasai</Badge>}
                  {v.level && <Badge tone="muted">{v.level}</Badge>}
                  <SpeakButton text={v.word} />
                </div>
                <div className={cn("grid transition-all", open === v.id ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className="overflow-hidden">
                    <div className="space-y-2 border-t border-dashed border-line bg-paper/60 px-4 py-4 text-sm">
                      {v.definition && <p>{v.definition}</p>}
                      {v.example && (
                        <p className="flex items-start gap-1 italic">
                          “{v.example}” <SpeakButton text={v.example} className="-mt-1" />
                        </p>
                      )}
                      {v.exampleId && <p className="text-muted">{v.exampleId}</p>}
                      {v.synonyms.length > 0 && (
                        <p className="text-muted">
                          <span className="font-semibold text-ink">Sinonim:</span> {v.synonyms.join(", ")}
                        </p>
                      )}
                      <button onClick={() => remove(v.id)} className="flex items-center gap-1 pt-1 text-xs text-muted hover:text-danger">
                        <Trash2 className="size-3.5" /> Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
