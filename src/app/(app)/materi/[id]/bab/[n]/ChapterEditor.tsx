"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Highlight from "@tiptap/extension-highlight";
import { Mathematics } from "@tiptap/extension-mathematics";
import { Placeholder } from "@tiptap/extensions";
import { Markdown as MarkdownExt } from "@tiptap/markdown";
import katex from "katex";
import {
  BetweenHorizontalEnd, BetweenVerticalEnd, Bold, Check, ChevronDown, Code, Heading3, Heading4, Highlighter, Italic, Link2, List, ListOrdered,
  ListTodo, Loader2, Minus, Pencil, Pilcrow, Quote, Redo2, RemoveFormatting, SquareCode, Strikethrough, Table2, Trash2, Underline,
  Undo2, Unlink,
} from "lucide-react";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { demoteHeadings, normalizeMath } from "@/lib/chapters";
import { INSERT_NOTE } from "@/lib/note-events";
import { SelectionMenu, SelectionTip } from "./SelectionMenu";
import { SlashCommand, SlashMenu } from "./SlashMenu";
import { KEYBOARD_BAR_HEIGHT, KeyboardBar } from "./KeyboardBar";
import { applyLink, type BlockContext } from "./blocks";
import { CodeBlock } from "./CodeBlockView";
import { setDisplay, useDisplay, type TextSize } from "@/lib/display";
import { cn } from "@/lib/utils";

type Status = "idle" | "dirty" | "saving" | "saved" | "error" | "conflict";
type MathEdit = { latex: string; block: boolean; pos?: number };

const COARSE = "(pointer: coarse)";
function subscribeCoarse(fn: () => void) {
  const mq = window.matchMedia(COARSE);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
}

/**
 * Isi bab sebagai catatan yang bisa diedit (seperti pelajarin.ai), tersimpan otomatis sebagai Markdown.
 * Mendukung rumus LaTeX, tabel, checklist, sorotan, menu "/" untuk menyisipkan blok (seperti Notion), dan menu seleksi.
 * Di layar sentuh editor mulai dalam mode baca supaya ketukan saat menggulir tidak memunculkan keyboard; saat mengetik,
 * alat format ada di bar di atas keyboard (`KeyboardBar`).
 */
export function ChapterEditor({ id, index, body, title }: { id: string; index: number; body: string; title: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [math, setMath] = useState<MathEdit | null>(null);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const url = `/api/materials/${id}/chapters/${index}`;
  const coarse = useSyncExternalStore(subscribeCoarse, () => window.matchMedia(COARSE).matches, () => false);
  const [touchEdit, setTouchEdit] = useState(false);
  const editable = !coarse || touchEdit;
  const ctx: BlockContext = { openMath: () => setMath({ latex: "", block: false }) };

  async function send(keepalive: boolean) {
    const md = pending.current;
    if (md === null) return;
    pending.current = null;
    setStatus("saving");
    try {
      const res = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: md, title }), keepalive });
      if (res.status === 409) {
        // Daftar bab diubah di tab lain: nomor bab ini kini bab lain, jadi jangan disimpan ke sana
        pending.current ??= md;
        return setStatus("conflict");
      }
      if (!res.ok) throw new Error();
      setStatus(pending.current === null ? "saved" : "dirty");
    } catch {
      pending.current ??= md; // suntingan yang lebih baru (bila ada) tetap diutamakan
      setStatus("error");
    }
  }
  // Satu penyimpanan pada satu waktu, supaya simpanan lama yang lambat/gagal tidak menimpa yang lebih baru.
  // Saat halaman ditutup/ditinggal (keepalive) langsung dikirim: menunggu antrean bisa tidak sempat.
  const queue = useRef<Promise<void>>(Promise.resolve());
  function flush(keepalive = false) {
    clearTimeout(timer.current);
    if (keepalive) return send(true);
    queue.current = queue.current.then(() => send(false));
    return queue.current;
  }
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] }, // `##` dipakai sebagai pemisah bab
        codeBlock: false, // diganti CodeBlock (kode berwarna + pilihan bahasa)
        link: { openOnClick: false, autolink: true, HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" } },
      }),
      CodeBlock,
      TableKit.configure({ table: { resizable: false } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight,
      Mathematics.configure({
        katexOptions: { throwOnError: false, strict: false },
        // Klik rumus untuk mengubahnya (dialog hanya muncul dalam mode ubah)
        inlineOptions: { onClick: (node, pos) => setMath({ latex: node.attrs.latex, block: false, pos }) },
        blockOptions: { onClick: (node, pos) => setMath({ latex: node.attrs.latex, block: true, pos }) },
      }),
      Placeholder.configure({
        placeholder: ({ editor: e, node }) =>
          node.type.name === "heading" ? (node.attrs.level === 3 ? "Judul" : "Subjudul") : e.isEmpty ? "Tulis catatanmu di sini… ketik / untuk menu" : "Ketik / untuk menu",
      }),
      MarkdownExt,
      SlashCommand,
    ],
    content: normalizeMath(body),
    contentType: "markdown",
    editorProps: {
      attributes: { class: "chapter-editor prose max-w-none focus:outline-none", "aria-label": `Isi bab ${title}`, spellcheck: "false" },
      // Baris yang diketik tidak boleh tertutup toolbar yang menempel (atas) atau bar di atas keyboard HP (bawah)
      scrollMargin: { top: 80, bottom: KEYBOARD_BAR_HEIGHT + 16, left: 0, right: 0 },
      scrollThreshold: { top: 80, bottom: KEYBOARD_BAR_HEIGHT + 16, left: 0, right: 0 },
    },
    onUpdate: ({ editor }) => {
      pending.current = editor.getMarkdown();
      setStatus("dirty");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => flushRef.current(), 1200);
    },
  });
  useEffect(() => {
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  // "Tambahkan ke catatan" dari jawaban Chat AI: sisipkan di akhir catatan (tersimpan otomatis lewat onUpdate)
  useEffect(() => {
    if (!editor) return;
    const onInsert = (e: Event) => {
      const md = demoteHeadings(normalizeMath((e as CustomEvent<string>).detail ?? "")).trim();
      if (md) editor.chain().insertContentAt(editor.state.doc.content.size, md, { contentType: "markdown" }).run();
    };
    window.addEventListener(INSERT_NOTE, onInsert);
    return () => window.removeEventListener(INSERT_NOTE, onInsert);
  }, [editor]);

  // Simpan yang belum terkirim saat halaman ditinggalkan
  useEffect(() => {
    const onHide = () => flushRef.current(true);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      flushRef.current(true);
    };
  }, []);

  return (
    <>
      <Toolbar
        editor={editor}
        editable={editable}
        compact={coarse}
        onToggle={() => {
          setTouchEdit(!touchEdit);
          setMath(null);
        }}
        status={status}
        onRetry={() => flush()}
        onMath={() => setMath({ latex: "", block: false })}
      />
      <SelectionTip />
      <div className="relative mt-6 min-h-[40dvh]">
        {editor ? <EditorContent editor={editor} /> : <Markdown className="chapter-editor max-w-none">{body}</Markdown>}
      </div>
      {editor && <SelectionMenu editor={editor} id={id} index={index} canEdit={editable} coarse={coarse} ctx={ctx} />}
      {editor && editable && <SlashMenu editor={editor} ctx={ctx} reserve={coarse ? KEYBOARD_BAR_HEIGHT : 0} />}
      {editor && coarse && editable && <KeyboardBar editor={editor} ctx={ctx} />}

      {math && editor && editable && <MathDialog editor={editor} edit={math} onClose={() => setMath(null)} />}
    </>
  );
}

/* ---------- Toolbar satu baris (seperti pelajarin.ai) ---------- */

const btn =
  "grid size-7 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink disabled:pointer-events-none disabled:opacity-35 pointer-coarse:size-[44px]";
const sep = <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />;
const ic = "size-[17px]";

/** `compact` (layar sentuh): hanya Ubah catatan/Selesai + Format; alat lain ada di bar atas keyboard. */
function Toolbar({
  editor, editable, compact, onToggle, status, onRetry, onMath,
}: {
  editor: Editor | null;
  editable: boolean;
  compact: boolean;
  onToggle: () => void;
  status: Status;
  onRetry: () => void;
  onMath: () => void;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            undo: e.can().undo(),
            redo: e.can().redo(),
            block: e.isActive("heading", { level: 3 }) ? "h3" : e.isActive("heading", { level: 4 }) ? "h4" : "p",
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            strike: e.isActive("strike"),
            code: e.isActive("code"),
            highlight: e.isActive("highlight"),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            task: e.isActive("taskList"),
            quote: e.isActive("blockquote"),
            codeBlock: e.isActive("codeBlock"),
            link: e.isActive("link"),
            table: e.isActive("table"),
          }
        : null,
  });
  const [linking, setLinking] = useState(false);
  const run = (fn: (e: Editor) => void) => () => editor && fn(editor);
  const tool = (label: string, icon: React.ReactNode, onClick: () => void, active = false, disabled = false) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(btn, active && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary")}
    >
      {icon}
    </button>
  );
  const blocks = [
    { key: "p", label: "Biasa", icon: Pilcrow, apply: (e: Editor) => e.chain().focus().setParagraph().run() },
    { key: "h3", label: "Judul", icon: Heading3, apply: (e: Editor) => e.chain().focus().setHeading({ level: 3 }).run() },
    { key: "h4", label: "Subjudul", icon: Heading4, apply: (e: Editor) => e.chain().focus().setHeading({ level: 4 }).run() },
  ];
  const block = blocks.find((b) => b.key === s?.block) ?? blocks[0];

  return (
    <div data-note-toolbar className="no-print relative mt-8 w-fit max-w-full lg:sticky lg:top-[76px] lg:z-10">
      {/* Pil selebar isinya supaya tidak ada ruang kosong di ujung kanan */}
      <div className="flex min-h-[46px] items-center rounded-full border border-line bg-paper/95 px-2 py-1.5 backdrop-blur-sm">
        <div role="group" aria-label="Format catatan" className="flex min-w-0 items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Mode baca / ubah hanya di layar sentuh */}
          <button
            type="button"
            onClick={onToggle}
            className={cn(
              "hidden h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold pointer-coarse:inline-flex",
              editable ? "bg-primary text-on-primary" : "bg-primary-soft text-primary",
            )}
          >
            {editable ? <Check className="size-4" /> : <Pencil className="size-4" />}
            {editable ? "Selesai" : "Ubah catatan"}
          </button>

          {editable && !compact && (
            <>
              {tool("Urungkan", <Undo2 className={ic} />, run((e) => e.chain().focus().undo().run()), false, !s?.undo)}
              {tool("Ulangi", <Redo2 className={ic} />, run((e) => e.chain().focus().redo().run()), false, !s?.redo)}
              {sep}
              <ToolMenu label={block.label} icon={<block.icon className="size-4" />} width={190}>
                {(close) =>
                  blocks.map((b) => (
                    <MenuItem key={b.key} active={b.key === block.key} onClick={() => { if (editor) b.apply(editor); close(); }}>
                      <b.icon className="size-4" /> {b.label}
                    </MenuItem>
                  ))
                }
              </ToolMenu>
            </>
          )}
          <ToolMenu label="Format" icon={<span className="text-[13px] font-semibold"><span className="text-[10px]">A</span>A</span>} width={250}>
            {(close) => (
              <>
                {editable && (
                  <>
                    <MenuItem active={s?.highlight} onClick={() => { editor?.chain().focus().toggleHighlight().run(); close(); }}>
                      <Highlighter className="size-4" /> Sorot teks
                    </MenuItem>
                    <MenuItem onClick={() => { editor?.chain().focus().unsetAllMarks().clearNodes().run(); close(); }}>
                      <RemoveFormatting className="size-4" /> Hapus format
                    </MenuItem>
                    <div className="my-1.5 h-px bg-line" />
                  </>
                )}
                <TextSizeRow />
              </>
            )}
          </ToolMenu>

          {editable && !compact && (
            <>
              {sep}
              {tool("Tebal", <Bold className={ic} />, run((e) => e.chain().focus().toggleBold().run()), s?.bold)}
              {tool("Miring", <Italic className={ic} />, run((e) => e.chain().focus().toggleItalic().run()), s?.italic)}
              {tool("Garis bawah", <Underline className={ic} />, run((e) => e.chain().focus().toggleUnderline().run()), s?.underline)}
              {tool("Coret", <Strikethrough className={ic} />, run((e) => e.chain().focus().toggleStrike().run()), s?.strike)}
              {tool("Kode", <Code className={ic} />, run((e) => e.chain().focus().toggleCode().run()), s?.code)}
              {sep}
              {tool("Daftar poin", <List className={ic} />, run((e) => e.chain().focus().toggleBulletList().run()), s?.bullet)}
              {tool("Daftar bernomor", <ListOrdered className={ic} />, run((e) => e.chain().focus().toggleOrderedList().run()), s?.ordered)}
              {tool("Daftar tugas", <ListTodo className={ic} />, run((e) => e.chain().focus().toggleTaskList().run()), s?.task)}
              {sep}
              {tool("Kutipan", <Quote className={ic} />, run((e) => e.chain().focus().toggleBlockquote().run()), s?.quote)}
              {tool("Blok kode", <SquareCode className={ic} />, run((e) => e.chain().focus().toggleCodeBlock().run()), s?.codeBlock)}
              {tool("Garis pemisah", <Minus className={ic} />, run((e) => e.chain().focus().setHorizontalRule().run()))}
              {sep}
              {s?.link
                ? tool("Hapus tautan", <Unlink className={ic} />, run((e) => e.chain().focus().extendMarkRange("link").unsetLink().run()), true)
                : tool("Tautan", <Link2 className={ic} />, () => setLinking(!linking), linking)}
              {sep}
              {tool("Tabel", <Table2 className={ic} />, run((e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()), s?.table, s?.table)}
              {s?.table && (
                <>
                  {tool("Tambah baris", <BetweenHorizontalEnd className={ic} />, run((e) => e.chain().focus().addRowAfter().run()))}
                  {tool("Tambah kolom", <BetweenVerticalEnd className={ic} />, run((e) => e.chain().focus().addColumnAfter().run()))}
                  {tool("Hapus tabel", <Trash2 className={ic} />, run((e) => e.chain().focus().deleteTable().run()))}
                </>
              )}
              {tool("Rumus (LaTeX)", <span className="font-serif text-[15px] italic leading-none">fx</span>, onMath)}
            </>
          )}
        </div>
      </div>

      <span className="absolute right-3 top-full mt-1 flex items-center gap-1.5 text-[11px] text-muted" role="status" aria-live="polite">
        {status === "saving" && <><Loader2 className="size-3.5 animate-spin" /> Menyimpan…</>}
        {status === "saved" && <><Check className="size-3.5 text-success" /> Tersimpan</>}
        {status === "error" && (
          <button type="button" onClick={onRetry} className="font-semibold text-danger hover:underline">
            Gagal menyimpan · coba lagi
          </button>
        )}
        {status === "conflict" && (
          <button type="button" onClick={() => window.location.reload()} className="font-semibold text-danger hover:underline">
            Daftar bab berubah · muat ulang
          </button>
        )}
      </span>
      {linking && editor && <LinkForm editor={editor} onClose={() => setLinking(false)} />}
    </div>
  );
}

/** Menu dropdown toolbar; posisinya `fixed` supaya tidak terpotong baris toolbar yang bisa digeser. */
function ToolMenu({ label, icon, width, children }: { label: string; icon: React.ReactNode; width: number; children: (close: () => void) => React.ReactNode }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const onDown = (e: MouseEvent) => !menu.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node) && setPos(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPos(null);
    const onMove = () => setPos(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [pos]);

  function toggle() {
    if (pos || !trigger.current) return setPos(null);
    const r = trigger.current.getBoundingClientRect();
    setPos({ top: r.bottom + 8, left: Math.max(12, Math.min(r.left, window.innerWidth - width - 12)) });
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggle}
        aria-expanded={!!pos}
        aria-haspopup="menu"
        className={cn(
          "flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-sm font-medium transition-colors pointer-coarse:h-[44px]",
          pos ? "bg-primary-soft text-primary" : "text-muted hover:bg-raised hover:text-ink",
        )}
      >
        {icon}
        {label}
        <ChevronDown className={cn("size-3.5 text-muted transition-transform", pos && "rotate-180")} />
      </button>
      {pos &&
        createPortal(
          <div ref={menu} role="menu" style={{ top: pos.top, left: pos.left, width }} className="animate-in fixed z-50 rounded-2xl border-2 border-line bg-card p-1.5 shadow-xl">
            {children(() => setPos(null))}
          </div>,
          document.body,
        )}
    </>
  );
}

function MenuItem({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="menuitem"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors pointer-coarse:min-h-[44px]",
        active ? "bg-primary-soft font-semibold text-primary" : "text-ink hover:bg-raised",
      )}
    >
      {children}
      {active && <Check className="ml-auto size-4" />}
    </button>
  );
}

const SIZES: { value: TextSize; px: number; title: string }[] = [
  { value: "sm", px: 13, title: "Kecil" },
  { value: "md", px: 15, title: "Normal" },
  { value: "lg", px: 17, title: "Besar" },
  { value: "xl", px: 19, title: "Sangat besar" },
];

/** Ukuran teks bacaan (sama dengan Pengaturan Tampilan di Profil, per perangkat). */
function TextSizeRow() {
  const d = useDisplay();
  return (
    <div className="px-1.5 pb-1 pt-1.5">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Ukuran teks</p>
      <div role="group" aria-label="Ukuran teks" className="grid grid-cols-4 gap-1 rounded-xl bg-raised p-1">
        {SIZES.map((x) => (
          <button
            key={x.value}
            type="button"
            title={x.title}
            aria-label={x.title}
            aria-pressed={d.text === x.value}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setDisplay("text", x.value)}
            style={{ fontSize: x.px }}
            className={cn("h-9 rounded-lg font-semibold transition-colors pointer-coarse:h-[42px]", d.text === x.value ? "bg-card text-primary shadow-sm" : "text-muted hover:text-ink")}
          >
            Aa
          </button>
        ))}
      </div>
    </div>
  );
}

function LinkForm({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [href, setHref] = useState("https://");
  return (
    <form
      className="animate-in absolute left-2 right-2 top-full z-20 mt-2 flex gap-2 rounded-2xl border-2 border-line bg-card p-2.5 shadow-xl sm:left-auto sm:w-[380px]"
      onSubmit={(e) => {
        e.preventDefault();
        applyLink(editor, href);
        onClose();
      }}
    >
      <input
        autoFocus
        autoComplete="off"
        spellCheck={false}
        value={href}
        onChange={(e) => setHref(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        aria-label="Alamat tautan"
        className="min-w-0 flex-1 rounded-xl border border-line bg-card px-3 text-[16px] outline-none focus:border-primary sm:text-sm"
      />
      <button type="submit" className="btn-3d rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary">Pasang</button>
    </form>
  );
}

/* ---------- Rumus LaTeX ---------- */

const EXAMPLES = ["\\frac{a}{b}", "x^{2}", "\\sqrt{x}", "\\sum_{i=1}^{n} x_i", "\\int_a^b f(x)\\,dx", "\\alpha", "\\le", "\\times"];

/** Sisipkan / ubah rumus LaTeX dengan pratinjau langsung (klik rumus di catatan untuk mengubahnya). */
function MathDialog({ editor, edit, onClose }: { editor: Editor; edit: MathEdit; onClose: () => void }) {
  const [latex, setLatex] = useState(edit.latex);
  const [block, setBlock] = useState(edit.block);
  const editing = edit.pos !== undefined;
  const preview = latex.trim() ? katex.renderToString(latex, { throwOnError: false, strict: false, displayMode: block }) : "";

  function save() {
    const value = latex.trim();
    const chain = editor.chain().focus();
    if (!value) {
      if (editing) (edit.block ? chain.deleteBlockMath({ pos: edit.pos }) : chain.deleteInlineMath({ pos: edit.pos })).run();
    } else if (editing) {
      (edit.block ? chain.updateBlockMath({ latex: value, pos: edit.pos }) : chain.updateInlineMath({ latex: value, pos: edit.pos })).run();
    } else {
      (block ? chain.insertBlockMath({ latex: value }) : chain.insertInlineMath({ latex: value })).run();
    }
    onClose();
  }

  return (
    <Modal
      title={editing ? "Ubah Rumus" : "Sisipkan Rumus"}
      description={<>Tulis dengan LaTeX. Contoh: <code className="text-ink">\frac{"{a}{b}"}</code> untuk pecahan.</>}
      onClose={onClose}
    >
      {!editing && (
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-raised p-1">
          {[{ v: false, l: "Dalam kalimat" }, { v: true, l: "Baris sendiri" }].map((o) => (
            <button
              key={o.l}
              type="button"
              aria-pressed={block === o.v}
              onClick={() => setBlock(o.v)}
              className={cn("h-9 rounded-lg text-sm font-semibold pointer-coarse:h-[42px]", block === o.v ? "bg-card text-primary shadow-sm" : "text-muted hover:text-ink")}
            >
              {o.l}
            </button>
          ))}
        </div>
      )}
      <textarea
        autoFocus
        autoComplete="off"
        value={latex}
        onChange={(e) => setLatex(e.target.value)}
        onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && save()}
        rows={3}
        spellCheck={false}
        aria-label="Rumus LaTeX"
        placeholder="E = mc^2"
        className="mt-4 min-h-24 w-full resize-y rounded-2xl border-2 border-line bg-paper px-4 py-3 font-mono text-[16px] leading-relaxed outline-none transition-colors focus:border-primary sm:text-sm"
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {EXAMPLES.map((x) => (
          <button key={x} type="button" onClick={() => setLatex((v) => (v ? `${v} ${x}` : x))} className="rounded-lg border border-line px-2 py-1 font-mono text-xs text-muted hover:border-primary hover:text-primary">
            {x}
          </button>
        ))}
      </div>
      <div className="mt-4 grid min-h-16 place-items-center overflow-x-auto rounded-2xl border-2 border-line bg-paper px-4 py-3 text-ink">
        {preview ? <div dangerouslySetInnerHTML={{ __html: preview }} /> : <span className="text-sm text-muted">Pratinjau rumus</span>}
      </div>
      <ModalActions onCancel={onClose}>
        <Button variant={editing && !latex.trim() ? "danger" : "primary"} size="lg" onClick={save}>
          {editing && !latex.trim() ? "Hapus rumus" : editing ? "Simpan" : "Sisipkan"}
        </Button>
      </ModalActions>
    </Modal>
  );
}
