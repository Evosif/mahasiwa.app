"use client";

import { useEffect, useId, useRef } from "react";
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
  const overlay = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const lockedRef = useRef(locked);
  useEffect(() => {
    onCloseRef.current = onClose;
    lockedRef.current = locked;
  }, [onClose, locked]);

  useEffect(() => {
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const currentOverlay = overlay.current;
    const panel = currentOverlay?.querySelector<HTMLElement>('[role="dialog"],[role="alertdialog"]');
    const focusables = () =>
      [...(panel?.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
      ) ?? [])].filter((el) => el.offsetParent !== null && !el.hasAttribute("disabled"));
    // Fokus masuk ke popup (kecuali sudah ada autoFocus di dalamnya)
    if (panel && !panel.contains(document.activeElement)) (focusables()[0] ?? panel).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !lockedRef.current) onCloseRef.current();
      if (e.key !== "Tab" || !panel) return;
      const list = focusables();
      if (!list.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      trigger?.focus?.();
    };
  }, []);

  const panel = {
    role,
    "aria-modal": true,
    "aria-labelledby": id,
    tabIndex: -1,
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
      ref={overlay}
      className="fixed inset-0 z-50 grid items-end justify-items-center overflow-y-auto overscroll-contain bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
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
