"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useEditorState, type Editor } from "@tiptap/react";
import { ArrowLeft, ArrowUp, Bold, Check, ChevronDown, Code, Highlighter, Italic, Link2, Loader2, PenLine, Sparkles, Strikethrough, Underline, Unlink, X } from "lucide-react";
import { ChatIcon } from "@/components/NoteIcons";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { demoteHeadings, normalizeMath } from "@/lib/chapters";
import { askAboutSelection } from "@/lib/note-events";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { BLOCKS, applyLink, type BlockContext } from "./blocks";
import { KEYBOARD_BAR_HEIGHT } from "./KeyboardBar";

const TIP_KEY = "mhs_tip_seleksi";
const TIP_EVENT = "mhs-tip-seleksi";
function subscribeTip(fn: () => void) {
  window.addEventListener(TIP_EVENT, fn);
  return () => window.removeEventListener(TIP_EVENT, fn);
}
function tipSeen() {
  try {
    return localStorage.getItem(TIP_KEY) === "1";
  } catch {
    return true;
  }
}

/** Tip sekali tampil di atas catatan: seleksi teks untuk bertanya/mengubah dengan AI. */
export function SelectionTip() {
  const seen = useSyncExternalStore(subscribeTip, tipSeen, () => true);
  if (seen) return null;
  return (
    <p className="no-print mt-4 flex items-start gap-2 rounded-2xl bg-primary-soft px-3.5 py-2.5 text-sm text-ink">
      <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <b>Tip:</b> seleksi teks untuk <b>Tanya AI</b> atau <b>Ubah dengan AI</b> (perjelas, sederhanakan, tambah contoh…). Ketik <b>/</b> untuk menyisipkan judul, daftar, tabel, atau rumus.
      </span>
      <button
        type="button"
        aria-label="Tutup tip"
        onClick={() => {
          try {
            localStorage.setItem(TIP_KEY, "1");
          } catch {
            // penyimpanan diblokir: tip tetap tertutup di sesi ini lewat event di bawah
          }
          window.dispatchEvent(new Event(TIP_EVENT));
        }}
        className="-my-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted hover:text-ink pointer-coarse:size-11"
      >
        <X className="size-4" />
      </button>
    </p>
  );
}

/** Perintah cepat "Ubah dengan AI" (seperti Notion AI). */
const PRESETS = [
  { label: "Perjelas", instruction: "Tulis ulang agar lebih jelas dan mudah dipahami tanpa mengubah maknanya." },
  { label: "Sederhanakan", instruction: "Sederhanakan bahasanya untuk orang awam dan jelaskan istilah yang sulit." },
  { label: "Tambah contoh", instruction: "Tambahkan satu contoh nyata yang relevan dari materi, lalu jelaskan kaitannya." },
  { label: "Lengkapi", instruction: "Lengkapi penjelasan yang masih kurang (kenapa dan bagaimana) berdasarkan materi." },
  { label: "Ringkas", instruction: "Ringkas menjadi lebih padat tanpa membuang gagasan penting." },
  { label: "Periksa kebenaran", instruction: "Periksa kebenarannya terhadap catatan bab dan perbaiki bila ada yang keliru." },
];

const pill =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-raised disabled:opacity-50 pointer-coarse:h-11 [&_svg]:size-4";
const mark =
  "grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink [&_svg]:size-[17px]";
const TURN_INTO = BLOCKS.filter((b) => b.turnInto);

/** Tepi bawah toolbar catatan di layar (dihitung tiap kali menu diposisikan, karena toolbar bisa menempel/tergulir). */
function toolbarBottom() {
  const r = document.querySelector("[data-note-toolbar]")?.getBoundingClientRect();
  return r && r.bottom > 0 ? r.bottom + 8 : 8;
}

/**
 * Menu yang muncul saat teks di catatan bab diseleksi (seperti Notion): "Tanya AI" (buka panel Chat AI dengan bagian itu),
 * "Ubah dengan AI" (perintah cepat / perintah sendiri → usulan AI → ganti bagian itu atau sisipkan di bawahnya),
 * lalu "Ubah jadi" (jenis blok), format teks, dan tautan. Di layar sentuh format ada di toolbar atas keyboard
 * (`KeyboardBar`), jadi menu ini hanya berisi aksi AI; di mode baca hanya "Tanya AI".
 */
export function SelectionMenu({
  editor, id, index, canEdit, coarse, ctx,
}: { editor: Editor; id: string; index: number; canEdit: boolean; coarse: boolean; ctx: BlockContext }) {
  const menu = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"menu" | "ubah" | "blok" | "tautan">("menu");
  const [href, setHref] = useState("");
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: TURN_INTO.find((b) => b.key !== "p" && b.active?.(e))?.key ?? "p",
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      highlight: e.isActive("highlight"),
      link: e.isActive("link"),
    }),
  });
  const block = TURN_INTO.find((b) => b.key === s.block) ?? TURN_INTO[0];
  // Jangan menumpuk toolbar catatan (atas) atau bar di atas keyboard HP (bawah): pindah ke sisi seleksi yang lain.
  const options = useMemo(
    () => ({
      placement: coarse ? ("bottom" as const) : ("top" as const),
      offset: 10,
      flip: () => ({ padding: { top: toolbarBottom(), bottom: coarse ? KEYBOARD_BAR_HEIGHT + 8 : 8 } }),
      shift: { padding: 8 },
      onHide: () => setMode("menu"),
    }),
    [coarse],
  );
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<{ md: string; from: number; to: number; label: string } | null>(null);

  function selection() {
    const { from, to } = editor.state.selection;
    return { from, to, text: editor.state.doc.textBetween(from, to, "\n\n").trim() };
  }

  function ask() {
    const { text } = selection();
    if (text) askAboutSelection(text);
  }

  async function revise(instruction: string, label: string) {
    const sel = selection();
    if (!sel.text || !instruction.trim()) return;
    setBusy(true);
    setError("");
    try {
      const { markdown } = await api<{ markdown: string }>(`/api/materials/${id}/chapters/${index}/revise`, { json: { text: sel.text, instruction } });
      setProposal({ md: markdown, from: sel.from, to: sel.to, label });
      setMode("menu");
      setCustom("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI gagal mengubah bagian ini");
    } finally {
      setBusy(false);
    }
  }

  function apply(where: "replace" | "below") {
    if (!proposal) return;
    const md = demoteHeadings(normalizeMath(proposal.md));
    const doc = editor.state.doc;
    // Seleksi "pilih semua" (Ctrl+A) berakhir di tingkat dokumen (depth 0): after(1) akan error, jadi sisipkan di akhir
    const $end = doc.resolve(Math.min(proposal.to, doc.content.size));
    const at = where === "replace" ? { from: proposal.from, to: Math.min(proposal.to, doc.content.size) } : $end.depth >= 1 ? $end.after(1) : doc.content.size;
    editor.chain().focus().insertContentAt(at, md, { contentType: "markdown" }).run();
    setProposal(null);
  }

  // Jaga fokus editor saat tombol menu ditekan supaya seleksi tidak hilang
  const keep = (e: React.MouseEvent) => e.preventDefault();

  return (
    <>
      <BubbleMenu
        editor={editor}
        className="z-40"
        options={options}
        shouldShow={({ editor: e, state, from, to, view }) => {
          if (from === to || !state.doc.textBetween(from, to, " ").trim()) return false;
          const inMenu = !!menu.current && menu.current.contains(document.activeElement);
          return view.hasFocus() || !e.isEditable || inMenu || busy;
        }}
      >
        <div ref={menu} className="no-print flex max-w-[calc(100vw-24px)] flex-col rounded-2xl border border-line bg-card p-1 shadow-xl">
          {mode === "menu" ? (
            <div className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button type="button" onMouseDown={keep} onClick={ask} className={cn(pill, "text-primary")}>
                <ChatIcon strokeWidth={1.8} /> Tanya AI
              </button>
              {canEdit && (
                <button type="button" onMouseDown={keep} onClick={() => setMode("ubah")} className={pill}>
                  <PenLine strokeWidth={1.8} /> Ubah dengan AI
                </button>
              )}
              {canEdit && !coarse && (
                <>
                  <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
                  <button type="button" onMouseDown={keep} onClick={() => setMode("blok")} title="Ubah jadi" className={cn(pill, "gap-1 px-2.5 font-medium text-muted hover:text-ink")}>
                    {block.label} <ChevronDown className="!size-3.5" />
                  </button>
                  <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
                  {(
                    [
                      ["Tebal", Bold, s.bold, () => editor.chain().focus().toggleBold().run()],
                      ["Miring", Italic, s.italic, () => editor.chain().focus().toggleItalic().run()],
                      ["Garis bawah", Underline, s.underline, () => editor.chain().focus().toggleUnderline().run()],
                      ["Coret", Strikethrough, s.strike, () => editor.chain().focus().toggleStrike().run()],
                      ["Kode", Code, s.code, () => editor.chain().focus().toggleCode().run()],
                      ["Sorot", Highlighter, s.highlight, () => editor.chain().focus().toggleHighlight().run()],
                    ] as const
                  ).map(([label, Icon, on, run]) => (
                    <button
                      key={label}
                      type="button"
                      title={label}
                      aria-label={label}
                      aria-pressed={on}
                      onMouseDown={keep}
                      onClick={run}
                      className={cn(mark, on && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary")}
                    >
                      <Icon />
                    </button>
                  ))}
                  <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />
                  {s.link ? (
                    <button type="button" title="Hapus tautan" aria-label="Hapus tautan" onMouseDown={keep} onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()} className={cn(mark, "bg-primary-soft text-primary")}>
                      <Unlink />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="Tautan"
                      aria-label="Tautan"
                      onMouseDown={keep}
                      onClick={() => {
                        setHref("");
                        setMode("tautan");
                      }}
                      className={mark}
                    >
                      <Link2 />
                    </button>
                  )}
                </>
              )}
            </div>
          ) : mode === "blok" ? (
            <div role="menu" aria-label="Ubah jadi" className="w-56 p-0.5">
              <div className="mb-0.5 flex items-center gap-1">
                <button type="button" onMouseDown={keep} onClick={() => setMode("menu")} aria-label="Kembali" className="grid size-8 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink">
                  <ArrowLeft className="size-4" />
                </button>
                <p className="text-[13px] font-semibold text-muted">Ubah jadi</p>
              </div>
              {TURN_INTO.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  role="menuitem"
                  onMouseDown={keep}
                  onClick={() => {
                    b.run(editor, ctx);
                    setMode("menu");
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm transition-colors",
                    b.key === block.key ? "bg-primary-soft font-semibold text-primary" : "text-ink hover:bg-raised",
                  )}
                >
                  <b.icon className="size-4" /> {b.label}
                  {b.key === block.key && <Check className="ml-auto size-4" />}
                </button>
              ))}
            </div>
          ) : mode === "tautan" ? (
            <form
              className="flex w-[min(360px,calc(100vw-40px))] items-center gap-1.5 p-1"
              onSubmit={(e) => {
                e.preventDefault();
                applyLink(editor, href);
                setMode("menu");
              }}
            >
              <input
                autoFocus
                type="url"
                autoComplete="off"
                value={href}
                onChange={(e) => setHref(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setMode("menu")}
                placeholder="Tempel alamat tautan…"
                aria-label="Alamat tautan"
                className="h-9 min-w-0 flex-1 rounded-full border-2 border-line bg-paper/60 px-3.5 text-[16px] outline-none focus:border-primary sm:text-sm"
              />
              <button type="submit" disabled={!href.trim()} className="btn-3d h-9 shrink-0 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-40">
                Pasang
              </button>
            </form>
          ) : (
            <div className="w-[min(420px,calc(100vw-40px))] p-1.5">
              <div className="mb-1.5 flex items-center gap-1">
                <button type="button" onMouseDown={keep} onClick={() => setMode("menu")} aria-label="Kembali" className="grid size-8 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink pointer-coarse:size-11">
                  <ArrowLeft className="size-4" />
                </button>
                <p className="text-[13px] font-semibold text-muted">Ubah bagian ini dengan AI</p>
                {busy && <Loader2 className="ml-auto size-4 animate-spin text-primary" />}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    disabled={busy}
                    onMouseDown={keep}
                    onClick={() => revise(p.instruction, p.label)}
                    className="h-9 rounded-full border-2 border-line px-3 text-[13px] font-semibold text-ink transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50 pointer-coarse:h-11"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  revise(custom, "Perintahmu");
                }}
                className="mt-2 flex items-center gap-1.5 rounded-full border-2 border-line bg-card py-1 pl-3.5 pr-1 focus-within:border-primary/60"
              >
                <input
                  autoComplete="off"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  maxLength={300}
                  disabled={busy}
                  placeholder="Atau tulis perintahmu, mis. jadikan tabel…"
                  className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted sm:text-sm"
                />
                <button type="submit" disabled={busy || !custom.trim()} aria-label="Kirim perintah" className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-on-primary disabled:opacity-40 pointer-coarse:size-10">
                  <ArrowUp className="size-4" strokeWidth={2.5} />
                </button>
              </form>
              {busy && <p className="mt-2 px-1 text-xs text-muted">AI sedang menulis ulang bagian ini…</p>}
              {error && <p className="mt-2 px-1 text-xs text-danger">{error}</p>}
            </div>
          )}
        </div>
      </BubbleMenu>

      {proposal && (
        <Modal title={`Usulan AI · ${proposal.label}`} description="Periksa dulu, lalu pilih cara memakainya." onClose={() => setProposal(null)} className="sm:max-w-[560px]">
          <div className="mt-4 max-h-[50dvh] overflow-y-auto rounded-2xl border-2 border-line bg-paper/60 p-4">
            <Markdown className="[--reading-size:15px]">{proposal.md}</Markdown>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2 max-sm:*:flex-1">
            <button type="button" onClick={() => setProposal(null)} className="inline-flex h-11 items-center justify-center rounded-2xl px-4 text-sm font-bold text-ink transition-colors hover:bg-raised pointer-coarse:h-[46px]">
              Batal
            </button>
            <Button type="button" variant="secondary" size="lg" onClick={() => apply("below")} className="btn-3d-line border-2">
              Sisipkan di bawah
            </Button>
            <Button type="button" size="lg" onClick={() => apply("replace")}>
              Ganti bagian ini
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
