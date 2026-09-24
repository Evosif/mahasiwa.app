"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, FileText, Image as ImageIcon, PlaySquare, Type, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { UploadForm, type UploadKind } from "./UploadForm";

const SOURCES = [
  { kind: "doc", label: "Dokumen", desc: "PDF, DOCX, PPTX, TXT", icon: FileText },
  { kind: "photo", label: "Foto Catatan", desc: "JPG, PNG, scan papan tulis", icon: ImageIcon },
  { kind: "text", label: "Tempel Teks", desc: "Catatan atau artikel", icon: Type },
  { kind: null, label: "YouTube", desc: "Segera hadir", icon: PlaySquare },
] as const;

/** Tombol "Materi Baru" yang membuka popup pilihan sumber materi. */
export function NewMaterialButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<UploadKind | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const chosen = SOURCES.find((s) => s.kind === kind);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          setKind(null);
          setOpen(true);
        }}
      >
        {children}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="new-material-title" className="animate-in w-full max-w-[540px] rounded-3xl bg-card p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2">
                {kind && (
                  <button onClick={() => setKind(null)} aria-label="Kembali" className="-ml-2 grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">
                    <ArrowLeft className="size-5" />
                  </button>
                )}
                <div>
                  <h2 id="new-material-title" className="text-lg font-bold sm:text-xl">
                    {chosen && kind ? chosen.label : "Buat Materi Baru"}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    {kind ? "AI akan membuat ringkasan, flashcard, dan kuis dari materi ini" : "Pilih sumber materi yang ingin diolah AI"}
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Tutup" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-5">
              {kind ? (
                <UploadForm key={kind} kind={kind} bare onDone={() => setOpen(false)} />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {SOURCES.map((s) => {
                    const soon = s.kind === null;
                    return (
                      <button
                        key={s.label}
                        type="button"
                        disabled={soon}
                        onClick={() => s.kind && setKind(s.kind)}
                        className={cn(
                          "group flex flex-col items-center rounded-2xl border-2 border-line bg-card px-3 py-5 text-center transition-all duration-200",
                          soon ? "opacity-55" : "hover:-translate-y-0.5 hover:border-primary hover:bg-primary-soft/60 hover:shadow-lg hover:shadow-primary/10",
                        )}
                      >
                        <span className={cn("grid size-11 place-items-center rounded-xl transition-colors", soon ? "bg-raised text-muted" : "bg-primary-soft text-primary group-hover:bg-primary group-hover:text-on-primary")}>
                          <s.icon className="size-5" />
                        </span>
                        <span className="mt-2.5 text-[15px] font-semibold group-hover:text-primary">{s.label}</span>
                        <span className="mt-0.5 text-xs text-muted">{s.desc}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
