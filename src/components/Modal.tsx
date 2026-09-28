"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Kerangka popup seragam (meniru pelajarin.ai): judul kiri + tombol ✕, isi, lalu tombol aksi rata kanan.
 * Beri `onSubmit` agar panel menjadi <form>.
 */
export function Modal({
  title,
  description,
  onClose,
  onSubmit,
  children,
  role = "dialog",
  locked,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  children?: React.ReactNode;
  role?: "dialog" | "alertdialog";
  /** Selama proses berjalan popup tidak bisa ditutup. */
  locked?: boolean;
  className?: string;
}) {
  const id = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !locked && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [locked, onClose]);

  const panel = {
    role,
    "aria-modal": true,
    "aria-labelledby": id,
    // HP: muncul dari bawah (bottom sheet); tablet/desktop: di tengah.
    className: cn("glass-panel animate-in w-full max-w-[480px] rounded-t-3xl p-5 sm:rounded-3xl sm:p-7", className),
  };
  const body = (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-bold leading-snug sm:text-xl">{title}</h2>
          {description && <div className="mt-1 text-sm leading-relaxed text-muted">{description}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={locked}
          aria-label="Tutup"
          className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink disabled:opacity-50 pointer-coarse:size-[44px]"
        >
          <X className="size-5" strokeWidth={1.5} />
        </button>
      </div>
      {children}
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 grid items-end justify-items-center overflow-y-auto bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !locked && onClose()}
    >
      {onSubmit ? <form onSubmit={onSubmit} {...panel}>{body}</form> : <div {...panel}>{body}</div>}
    </div>
  );
}

/** Baris tombol di bawah popup: "Batal" polos + tombol utama, rata kanan. */
export function ModalActions({
  onCancel, cancelLabel = "Batal", disabled, focusCancel, children,
}: { onCancel: () => void; cancelLabel?: React.ReactNode; disabled?: boolean; focusCancel?: boolean; children: React.ReactNode }) {
  return (
    // Di HP kedua tombol sama lebar; di layar lebar rata kanan.
    <div className="mt-6 flex items-center gap-2 *:flex-1 sm:justify-end sm:*:flex-none">
      <button
        type="button"
        onClick={onCancel}
        disabled={disabled}
        autoFocus={focusCancel}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-ink transition-colors hover:bg-raised disabled:opacity-50 pointer-coarse:h-[46px]"
      >
        {cancelLabel}
      </button>
      {children}
    </div>
  );
}
