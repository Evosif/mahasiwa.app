"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Extension, type Editor } from "@tiptap/react";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import { cn } from "@/lib/utils";
import { filterBlocks, type Block, type BlockContext } from "./blocks";

const SLASH_SHOW = "mhs:slash-show";
const SLASH_HIDE = "mhs:slash-hide";
const SLASH_KEY = "mhs:slash-key";
type Menu = SuggestionProps<Block, Block>;

/**
 * Menu "/" seperti Notion: ketik garis miring di awal baris atau setelah spasi → pilih blok (judul, daftar, tabel,
 * rumus, Tanya AI…). Ekstensi ini hanya mendeteksi & menghapus teks "/…"; tampilannya diurus komponen `SlashMenu`
 * lewat event window (tombol panah/Enter diteruskan sebagai event yang bisa dibatalkan).
 */
export const SlashCommand = Extension.create({
  name: "slashCommand",
  addProseMirrorPlugins() {
    const emit = (type: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(type, { detail, cancelable: true }));
    return [
      Suggestion<Block, Block>({
        editor: this.editor,
        char: "/",
        // Tidak aktif di blok kode / kode sebaris (garis miring di sana memang bagian kode)
        allow: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);
          return !$from.parent.type.spec.code && !$from.marks().some((m) => m.type.name === "code");
        },
        items: ({ query }) => filterBlocks(query),
        command: ({ editor, range }) => {
          editor.chain().focus().deleteRange(range).run();
        },
        render: () => ({
          onStart: (p) => emit(SLASH_SHOW, p),
          onUpdate: (p) => emit(SLASH_SHOW, p),
          onExit: () => emit(SLASH_HIDE),
          // `false` dari dispatchEvent = event dibatalkan = tombol sudah ditangani menu
          onKeyDown: ({ event }) => !emit(SLASH_KEY, event),
        }),
      }),
    ];
  },
});

const WIDTH = 288;
const MAX_H = 340;

/** `reserve` = tinggi toolbar HP di atas keyboard (menu tidak boleh tertutup olehnya). */
export function SlashMenu({ editor, ctx, reserve }: { editor: Editor; ctx: BlockContext; reserve: number }) {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [active, setActive] = useState(0);
  const [, setTick] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  function pick(m: Menu, b: Block) {
    m.command(b); // hapus teks "/…"
    b.run(editor, ctx);
  }

  useEffect(() => {
    const onShow = (e: Event) => {
      const p = (e as CustomEvent<Menu>).detail;
      if (p.query !== menu?.query) setActive(0);
      setMenu(p);
    };
    const onHide = () => setMenu(null);
    const onKey = (e: Event) => {
      const key = (e as CustomEvent<KeyboardEvent>).detail.key;
      const n = menu?.items.length ?? 0;
      if (!menu || !n) return;
      if (key === "ArrowDown") setActive((active + 1) % n);
      else if (key === "ArrowUp") setActive((active - 1 + n) % n);
      else if (key === "Enter" || key === "Tab") pick(menu, menu.items[active]);
      else return;
      e.preventDefault();
    };
    window.addEventListener(SLASH_SHOW, onShow);
    window.addEventListener(SLASH_HIDE, onHide);
    window.addEventListener(SLASH_KEY, onKey);
    editor.on("blur", onHide); // klik di luar catatan → menu tertutup (muncul lagi saat lanjut mengetik)
    return () => {
      window.removeEventListener(SLASH_SHOW, onShow);
      window.removeEventListener(SLASH_HIDE, onHide);
      window.removeEventListener(SLASH_KEY, onKey);
      editor.off("blur", onHide);
    };
  });

  // Ikuti posisi kursor saat halaman digulir / keyboard HP muncul
  useEffect(() => {
    if (!menu) return;
    const bump = () => setTick((t) => t + 1);
    window.addEventListener("scroll", bump, true);
    window.addEventListener("resize", bump);
    window.visualViewport?.addEventListener("resize", bump);
    return () => {
      window.removeEventListener("scroll", bump, true);
      window.removeEventListener("resize", bump);
      window.visualViewport?.removeEventListener("resize", bump);
    };
  }, [menu]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, menu]);

  const rect = menu?.clientRect?.();
  if (!menu || !rect) return null;

  const viewH = (window.visualViewport?.height ?? window.innerHeight) + (window.visualViewport?.offsetTop ?? 0) - reserve;
  const below = viewH - rect.bottom - 12;
  const up = below < 220 && rect.top > below;
  const maxHeight = Math.min(MAX_H, up ? rect.top - 12 : below);
  const width = Math.min(WIDTH, window.innerWidth - 16);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

  return createPortal(
    <div
      ref={list}
      role="listbox"
      aria-label="Sisipkan blok"
      onMouseDown={(e) => e.preventDefault()}
      style={{ left, width, maxHeight, top: up ? rect.top - 6 : rect.bottom + 6, transform: up ? "translateY(-100%)" : undefined }}
      className="animate-in no-print fixed z-50 overflow-y-auto rounded-2xl border-2 border-line bg-card p-1.5 shadow-xl"
    >
      <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Blok</p>
      {menu.items.length ? (
        menu.items.map((b, i) => (
          <button
            key={b.key}
            type="button"
            role="option"
            aria-selected={i === active}
            data-index={i}
            onMouseEnter={() => setActive(i)}
            onClick={() => pick(menu, b)}
            className={cn("flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors pointer-coarse:min-h-[48px]", i === active ? "bg-raised" : "hover:bg-raised")}
          >
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-card [&_svg]:size-[18px]", b.key === "ai" ? "text-primary" : "text-ink")}>
              <b.icon />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">{b.label}</span>
              <span className="block truncate text-xs text-muted">{b.desc}</span>
            </span>
          </button>
        ))
      ) : (
        <p className="px-2.5 py-2 text-sm text-muted">Tidak ada blok “{menu.query}”</p>
      )}
    </div>,
    document.body,
  );
}
