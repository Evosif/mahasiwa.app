"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, Loader2, Minus } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Share = { token: string; chapters: number[]; flashcards: boolean; views: number };

/** Salin teks; cadangan `execCommand` untuk alamat http non-localhost (mis. dibuka dari HP lewat IP lokal). */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    el.remove();
  }
}

/**
 * Popup "Bagikan Catatan" (seperti pelajarin.ai): centang catatan/bab/flashcard yang boleh dilihat lewat tautan
 * publik `/b/[token]` tanpa akun; ikon tautan menyalin alamat bagian itu (sekaligus membagikannya bila belum dicentang).
 */
export function ShareDialog({ id, title, chapters, cards, onClose }: { id: string; title: string; chapters: string[]; cards: number; onClose: () => void }) {
  const [share, setShare] = useState<Share | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    api<Share>(`/api/materials/${id}/share`).then(setShare, (err: Error) => setError(err.message));
    return () => clearTimeout(timer.current);
  }, [id]);

  const shared = new Set(share?.chapters ?? []);
  const all = chapters.length > 0 && chapters.every((_, i) => shared.has(i));
  const some = !all && shared.size > 0;
  const base = share ? `${location.origin}/b/${share.token}` : "";

  function update(patch: Partial<Pick<Share, "chapters" | "flashcards">>) {
    setShare((s) => (s ? { ...s, ...patch } : s));
    queue.current = queue.current
      .then(() => api(`/api/materials/${id}/share`, { method: "PATCH", json: patch }))
      .catch((err: Error) => setError(err.message));
  }

  const toggleChapter = (i: number, on = !shared.has(i)) =>
    update({ chapters: on ? [...shared, i].sort((a, b) => a - b) : [...shared].filter((x) => x !== i) });

  async function copy(key: string, path: string, enable: () => void) {
    enable();
    await copyText(base + path);
    setCopied(key);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(""), 1800);
  }

  async function shareMain() {
    const url = base;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    await copy("main", "", () => {});
  }

  const nothing = shared.size === 0 && !share?.flashcards;

  return (
    <Modal
      title="Bagikan Catatan"
      description="Centang bagian yang boleh dibaca teman. Siapa pun yang punya tautannya bisa melihat tanpa perlu akun."
      onClose={onClose}
    >
      {!share ? (
        <div className="mt-6 grid h-32 place-items-center text-muted">
          {error ? <ErrorText>{error}</ErrorText> : <Loader2 className="size-6 animate-spin" />}
        </div>
      ) : (
        <>
          <div className="-mx-2 mt-5 max-h-[min(52dvh,440px)] overflow-y-auto px-2">
            <Row
              label="Catatan"
              strong
              state={all ? "on" : some ? "some" : "off"}
              onToggle={() => update({ chapters: all ? [] : chapters.map((_, i) => i) })}
              copied={copied === "notes"}
              onCopy={() => copy("notes", "", () => shared.size === 0 && update({ chapters: chapters.map((_, i) => i) }))}
            />
            {chapters.length > 0 && (
              <ul className="ml-[15px] border-l-2 border-line pl-3">
                {chapters.map((c, i) => (
                  <li key={i}>
                    <Row
                      label={c}
                      state={shared.has(i) ? "on" : "off"}
                      onToggle={() => toggleChapter(i)}
                      copied={copied === `bab-${i}`}
                      onCopy={() => copy(`bab-${i}`, `/bab/${i + 1}`, () => !shared.has(i) && toggleChapter(i, true))}
                    />
                  </li>
                ))}
              </ul>
            )}
            <Row
              label="Flashcards"
              hint={`${cards} kartu`}
              strong
              state={share.flashcards ? "on" : "off"}
              onToggle={() => update({ flashcards: !share.flashcards })}
              copied={copied === "cards"}
              onCopy={() => copy("cards", "/flashcard", () => !share.flashcards && update({ flashcards: true }))}
            />
          </div>

          {error && <div className="mt-3"><ErrorText>{error}</ErrorText></div>}
          <p className="mt-4 text-sm text-muted" aria-live="polite">
            {copied ? <span className="font-semibold text-success">Tautan disalin</span> : `${share.views} kali dilihat`}
          </p>
          <ModalActions onCancel={onClose} cancelLabel="Tutup">
            <Button size="lg" onClick={shareMain} disabled={nothing}>
              <Link2 className="size-4" /> Bagikan tautan
            </Button>
          </ModalActions>
        </>
      )}
    </Modal>
  );
}

function Row({
  label, hint, strong, state, onToggle, copied, onCopy,
}: { label: string; hint?: string; strong?: boolean; state: "on" | "off" | "some"; onToggle: () => void; copied: boolean; onCopy: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={state === "some" ? "mixed" : state === "on"}
        onClick={onToggle}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-2xl py-1.5 pl-1 pr-2 text-left transition-colors hover:bg-raised/60"
      >
        <span
          className={cn(
            "grid size-[22px] shrink-0 place-items-center rounded-full transition-colors",
            state === "off" ? "border-2 border-line" : "bg-primary text-on-primary",
          )}
        >
          {state === "on" && <Check className="size-3.5" strokeWidth={3} />}
          {state === "some" && <Minus className="size-3.5" strokeWidth={3} />}
        </span>
        <span className={cn("min-w-0 truncate", strong ? "font-bold text-ink" : "text-ink/85")}>{label}</span>
        {hint && <span className="shrink-0 text-xs text-muted">{hint}</span>}
      </button>
      <button
        type="button"
        onClick={onCopy}
        aria-label={`Salin tautan ${label}`}
        title="Salin tautan"
        className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink pointer-coarse:size-[44px]"
      >
        {copied ? <Check className="size-[18px] text-success" strokeWidth={2.2} /> : <Link2 className="size-[18px]" strokeWidth={1.6} />}
      </button>
    </div>
  );
}
