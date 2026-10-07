"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold, Code, Highlighter, Italic, KeyboardOff, Link2, List, ListOrdered, ListTodo, Plus, Redo2, Strikethrough, Underline, Undo2, Unlink, X,
} from "lucide-react";
import { ChatIcon } from "@/components/NoteIcons";
import { askAboutSelection, openChat } from "@/lib/note-events";
import { cn } from "@/lib/utils";
import { BLOCKS, applyLink, type BlockContext } from "./blocks";

/** Tinggi bar (dipakai menu "/" supaya tidak tertutup). */
export const KEYBOARD_BAR_HEIGHT = 56;

function subscribeViewport(fn: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", fn);
  vv?.addEventListener("scroll", fn);
  window.addEventListener("resize", fn);
  return () => {
    vv?.removeEventListener("resize", fn);
    vv?.removeEventListener("scroll", fn);
    window.removeEventListener("resize", fn);
  };
}
/** Tinggi keyboard di atas tepi bawah layout (iOS tidak mengecilkan layout saat keyboard muncul). */
function keyboardInset() {
  const vv = window.visualViewport;
  return vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
}

const btn =
  "grid size-11 shrink-0 place-items-center rounded-xl text-ink transition-colors active:bg-raised disabled:opacity-35 [&_svg]:size-5";
const sep = <span className="mx-1 h-6 w-px shrink-0 bg-line" aria-hidden />;
const keep = (e: React.MouseEvent) => e.preventDefault();

/**
 * Toolbar catatan di atas keyboard HP/tablet (seperti Notion): muncul saat mengetik di catatan.
 * + = sisipkan blok, Tanya AI, format teks, daftar, tautan, rumus, urungkan, tutup keyboard.
 */
export function KeyboardBar({ editor, ctx }: { editor: Editor; ctx: BlockContext }) {
  const [focused, setFocused] = useState(() => editor.isFocused);
  const [panel, setPanel] = useState<"blocks" | "link" | null>(null);
  const [href, setHref] = useState("");
  const inset = useSyncExternalStore(subscribeViewport, keyboardInset, () => 0);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      highlight: e.isActive("highlight"),
      code: e.isActive("code"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      task: e.isActive("taskList"),
      link: e.isActive("link"),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const visible = focused || panel !== null;

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const onFocus = () => {
      clearTimeout(t);
      setFocused(true);
    };
    // Jeda singkat: ketukan tombol bar bisa memicu blur sesaat
    const onBlur = () => {
      t = setTimeout(() => setFocused(false), 200);
    };
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    return () => {
      clearTimeout(t);
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
    };
  }, [editor]);

  // Tombol Chat AI mengambang disembunyikan selama bar tampil supaya tidak bertumpuk
  useEffect(() => {
    if (!visible) return;
    document.body.setAttribute("data-note-bar", "");
    return () => document.body.removeAttribute("data-note-bar");
  }, [visible]);

  if (!visible) return null;

  const chain = () => editor.chain().focus();
  const tool = (label: string, icon: React.ReactNode, onClick: () => void, active = false, disabled = false) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={keep}
      onClick={onClick}
      className={cn(btn, active && "bg-primary-soft text-primary")}
    >
      {icon}
    </button>
  );

  function ask() {
    const { from, to, empty } = editor.state.selection;
    const text = empty ? "" : editor.state.doc.textBetween(from, to, "\n\n").trim();
    setPanel(null);
    editor.commands.blur();
    if (text) askAboutSelection(text);
    else openChat();
  }

  return (
    <div
      className="no-print fixed inset-x-0 z-40 border-t border-line bg-card/95 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] backdrop-blur-sm"
      style={{ bottom: inset }}
    >
      {panel === "blocks" && (
        <div className="max-h-[45dvh] overflow-y-auto border-b border-line px-3 pb-3 pt-2">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Sisipkan blok</p>
            <button type="button" aria-label="Tutup" onMouseDown={keep} onClick={() => setPanel(null)} className={cn(btn, "text-muted")}>
              <X />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BLOCKS.map((b) => (
              <button
                key={b.key}
                type="button"
                onMouseDown={keep}
                onClick={() => {
                  setPanel(null);
                  b.run(editor, ctx);
                }}
                className={cn(
                  "flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 py-2 text-center text-xs font-semibold",
                  b.active?.(editor) ? "border-primary bg-primary-soft text-primary" : "border-line bg-paper/60 text-ink",
                  b.key === "ai" && "text-primary",
                )}
              >
                <b.icon className="size-5" />
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {panel === "link" ? (
        <form
          className="flex h-14 items-center gap-2 px-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPanel(null);
            applyLink(editor, href);
          }}
        >
          <input
            autoFocus
            type="url"
            inputMode="url"
            autoComplete="off"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            placeholder="Tempel alamat tautan…"
            aria-label="Alamat tautan"
            className="h-11 min-w-0 flex-1 rounded-xl border-2 border-line bg-paper/60 px-3 text-[16px] outline-none focus:border-primary"
          />
          <button type="submit" className="btn-3d h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary">
            Pasang
          </button>
          <button
            type="button"
            aria-label="Batal"
            onClick={() => {
              setPanel(null);
              editor.commands.focus();
            }}
            className={cn(btn, "text-muted")}
          >
            <X />
          </button>
        </form>
      ) : (
        <div className="flex h-14 items-center">
          <div role="toolbar" aria-label="Format catatan" className="flex min-w-0 flex-1 items-center overflow-x-auto px-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tool("Sisipkan blok", <Plus />, () => setPanel(panel === "blocks" ? null : "blocks"), panel === "blocks")}
            <button type="button" onMouseDown={keep} onClick={ask} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-primary active:bg-raised">
              <ChatIcon className="size-5" strokeWidth={1.8} /> Tanya AI
            </button>
            {sep}
            {tool("Tebal", <Bold />, () => chain().toggleBold().run(), s.bold)}
            {tool("Miring", <Italic />, () => chain().toggleItalic().run(), s.italic)}
            {tool("Garis bawah", <Underline />, () => chain().toggleUnderline().run(), s.underline)}
            {tool("Coret", <Strikethrough />, () => chain().toggleStrike().run(), s.strike)}
            {tool("Sorot", <Highlighter />, () => chain().toggleHighlight().run(), s.highlight)}
            {tool("Kode", <Code />, () => chain().toggleCode().run(), s.code)}
            {sep}
            {tool("Daftar poin", <List />, () => chain().toggleBulletList().run(), s.bullet)}
            {tool("Daftar bernomor", <ListOrdered />, () => chain().toggleOrderedList().run(), s.ordered)}
            {tool("Daftar tugas", <ListTodo />, () => chain().toggleTaskList().run(), s.task)}
            {sep}
            {s.link
              ? tool("Hapus tautan", <Unlink />, () => chain().extendMarkRange("link").unsetLink().run(), true)
              : tool("Tautan", <Link2 />, () => {
                  setHref("");
                  setPanel("link");
                })}
            {tool("Rumus", <span className="font-serif text-[16px] italic leading-none">fx</span>, ctx.openMath)}
            {sep}
            {tool("Urungkan", <Undo2 />, () => chain().undo().run(), false, !s.undo)}
            {tool("Ulangi", <Redo2 />, () => chain().redo().run(), false, !s.redo)}
          </div>
          <button
            type="button"
            aria-label="Tutup keyboard"
            title="Tutup keyboard"
            onMouseDown={keep}
            onClick={() => {
              setPanel(null);
              editor.commands.blur();
            }}
            className="grid h-11 w-12 shrink-0 place-items-center border-l border-line text-muted [&_svg]:size-5"
          >
            <KeyboardOff />
          </button>
        </div>
      )}
    </div>
  );
}
