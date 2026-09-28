"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, Link2, Swords, UserRound } from "lucide-react";
import { Button, ErrorText, Label } from "@/components/ui";
import { Dropdown } from "@/components/Dropdown";
import { Modal, ModalActions } from "@/components/Modal";
import { api } from "@/lib/fetcher";
import { DUEL_COUNTS, DUEL_SECONDS } from "@/lib/duel-rules";
import { cn } from "@/lib/utils";

export type DuelMaterial = { id: string; title: string; chapters: string[] };

const field =
  "h-[45px] w-full rounded-2xl border-2 border-line bg-paper/60 px-4 text-[16px] text-ink outline-none transition-colors focus:border-primary sm:text-sm";

/**
 * Tombol + popup "Buat Duel": pilih materi & bab (soal dibuat AI dari catatannya), jumlah soal, lalu lawan:
 * lewat tautan (teman), terbuka (siapa pun, termasuk kampus lain), atau orang tertentu dari Leaderboard (`opponent`).
 */
export function NewDuel({ materials, opponent }: { materials: DuelMaterial[]; opponent?: { id: string; name: string } | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(!!opponent);
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? "");
  const [chapter, setChapter] = useState("-1");
  const [count, setCount] = useState<number>(5);
  const [mode, setMode] = useState<"link" | "open">("link");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const material = materials.find((m) => m.id === materialId);

  function close() {
    setOpen(false);
    // Dibuka dari tombol "Tantang" di Leaderboard: lepas lawannya supaya "Buat Duel" berikutnya kembali biasa
    if (opponent) router.replace("/duel");
  }

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  async function create() {
    setBusy(true);
    setSeconds(0);
    setError("");
    try {
      const { id } = await api<{ id: string }>("/api/duels", {
        json: { materialId, chapter: Number(chapter), count, open: mode === "open", opponentId: opponent?.id },
      });
      router.push(`/duel/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const modes = [
    { key: "link" as const, icon: Link2, label: "Tantang teman", desc: "Kirim tautan lewat WhatsApp" },
    { key: "open" as const, icon: Globe, label: "Terbuka", desc: "Siapa pun bisa menerima, termasuk kampus lain" },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6"
      >
        <Swords className="size-5" /> Buat Duel
      </button>
      {open && (
        <Modal
          title={opponent ? `Tantang ${opponent.name}` : "Buat Duel"}
          description={`Soal pilihan ganda dibuat AI dari catatan materimu. Tiap soal ${DUEL_SECONDS} detik; jawaban benar dan cepat dapat poin lebih besar.`}
          onClose={() => !busy && close()}
          onSubmit={(e) => {
            e.preventDefault();
            if (materialId) create();
          }}
          locked={busy}
          className="sm:max-w-[520px]"
        >
          {materials.length === 0 ? (
            <p className="mt-5 rounded-2xl border-2 border-dashed border-line px-4 py-5 text-center text-sm text-muted">
              Duel memakai soal dari materimu. <Link href="/dashboard" className="font-semibold text-primary hover:underline">Unggah materi dulu</Link>, lalu kembali ke sini.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <Label>Materi</Label>
                <Dropdown
                  value={materialId}
                  onChange={(v) => {
                    setMaterialId(v);
                    setChapter("-1");
                  }}
                  options={materials.map((m) => ({ value: m.id, label: m.title }))}
                  className={field}
                  aria-label="Materi"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
                <div>
                  <Label>Bab</Label>
                  <Dropdown
                    value={chapter}
                    onChange={setChapter}
                    options={[{ value: "-1", label: "Semua bab" }, ...(material?.chapters ?? []).map((t, i) => ({ value: String(i), label: `Bab ${i + 1}: ${t}` }))]}
                    className={field}
                    aria-label="Bab"
                  />
                </div>
                <div>
                  <Label>Jumlah soal</Label>
                  <div role="radiogroup" aria-label="Jumlah soal" className="flex h-[45px] rounded-2xl border-2 border-line bg-paper/60 p-1">
                    {DUEL_COUNTS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={count === n}
                        onClick={() => setCount(n)}
                        className={cn("flex-1 rounded-xl text-sm font-semibold tabular-nums transition-colors", count === n ? "bg-primary-soft text-primary" : "text-muted hover:text-ink")}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <Label>Lawan</Label>
                {opponent ? (
                  <p className="flex h-[45px] items-center gap-2.5 rounded-2xl border-2 border-primary bg-primary-soft px-4 text-sm font-semibold text-primary">
                    <UserRound className="size-4 shrink-0" /> <span className="truncate">{opponent.name}</span>
                  </p>
                ) : (
                  <div role="radiogroup" aria-label="Lawan" className="grid grid-cols-2 gap-2">
                    {modes.map((m) => {
                      const on = mode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => setMode(m.key)}
                          className={cn(
                            "flex flex-col items-start gap-1 rounded-2xl border-2 p-3 text-left transition-colors",
                            on ? "border-primary bg-primary-soft" : "border-line bg-paper/60 hover:border-primary/50",
                          )}
                        >
                          <m.icon className={cn("size-5", on ? "text-primary" : "text-muted")} strokeWidth={1.8} />
                          <span className={cn("text-sm font-bold", on && "text-primary")}>{m.label}</span>
                          <span className="text-xs leading-snug text-muted">{m.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="mt-3 empty:hidden">
            <ErrorText>{error}</ErrorText>
          </div>
          <ModalActions onCancel={close} disabled={busy}>
            <Button size="lg" loading={busy} disabled={!materialId}>
              {busy ? `Menyiapkan soal… ${seconds} dtk` : "Buat Duel"}
            </Button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
