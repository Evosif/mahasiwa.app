import type { Editor } from "@tiptap/react";
import { Heading3, Heading4, List, ListOrdered, ListTodo, Minus, Pilcrow, Quote, SquareCode, Table2 } from "lucide-react";
import { ChatIcon } from "@/components/NoteIcons";
import { openChat } from "@/lib/note-events";

/** Aksi tambahan yang butuh komponen editor (dialog rumus). */
export type BlockContext = { openMath: () => void };

export type Block = {
  key: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Kata kunci pencarian menu "/" (juga istilah Inggris yang sering diketik). */
  keywords: string;
  /** Bisa dipakai untuk mengubah blok yang sedang dipilih ("Ubah jadi"). */
  turnInto?: boolean;
  active?: (e: Editor) => boolean;
  run: (e: Editor, ctx: BlockContext) => void;
};

const FxIcon = ({ className }: { className?: string }) => (
  <span className={`grid place-items-center font-serif text-[15px] italic leading-none ${className ?? ""}`}>fx</span>
);

/**
 * Blok catatan seperti Notion: dipakai menu "/" (ketik garis miring), tombol + di toolbar HP, dan "Ubah jadi"
 * di menu seleksi. Semua mengubah/menyisipkan di posisi kursor.
 */
export const BLOCKS: Block[] = [
  { key: "p", label: "Teks", desc: "Paragraf biasa", icon: Pilcrow, keywords: "teks paragraf biasa text", turnInto: true,
    active: (e) => e.isActive("paragraph") && !e.isActive("bulletList") && !e.isActive("orderedList") && !e.isActive("taskList") && !e.isActive("blockquote"),
    run: (e) => e.chain().focus().clearNodes().run() },
  { key: "h3", label: "Judul", desc: "Judul bagian", icon: Heading3, keywords: "judul heading h3 besar", turnInto: true,
    active: (e) => e.isActive("heading", { level: 3 }), run: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { key: "h4", label: "Subjudul", desc: "Judul lebih kecil", icon: Heading4, keywords: "subjudul heading h4 kecil", turnInto: true,
    active: (e) => e.isActive("heading", { level: 4 }), run: (e) => e.chain().focus().setHeading({ level: 4 }).run() },
  { key: "ul", label: "Daftar poin", desc: "Poin-poin", icon: List, keywords: "daftar poin bullet list", turnInto: true,
    active: (e) => e.isActive("bulletList"), run: (e) => e.chain().focus().toggleBulletList().run() },
  { key: "ol", label: "Daftar bernomor", desc: "Langkah 1, 2, 3", icon: ListOrdered, keywords: "daftar nomor angka numbered ordered list", turnInto: true,
    active: (e) => e.isActive("orderedList"), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { key: "task", label: "Daftar tugas", desc: "Centang yang sudah beres", icon: ListTodo, keywords: "tugas checklist todo centang", turnInto: true,
    active: (e) => e.isActive("taskList"), run: (e) => e.chain().focus().toggleTaskList().run() },
  { key: "quote", label: "Kutipan", desc: "Sorot kalimat penting", icon: Quote, keywords: "kutipan quote penting", turnInto: true,
    active: (e) => e.isActive("blockquote"), run: (e) => e.chain().focus().toggleBlockquote().run() },
  { key: "code", label: "Blok kode", desc: "Kode program", icon: SquareCode, keywords: "kode code program", turnInto: true,
    active: (e) => e.isActive("codeBlock"), run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { key: "hr", label: "Garis pemisah", desc: "Pisahkan bagian", icon: Minus, keywords: "garis pemisah divider hr",
    run: (e) => e.chain().focus().setHorizontalRule().run() },
  { key: "table", label: "Tabel", desc: "Bandingkan dalam kolom", icon: Table2, keywords: "tabel table kolom perbandingan",
    run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { key: "math", label: "Rumus", desc: "Rumus matematika (LaTeX)", icon: FxIcon, keywords: "rumus matematika latex math persamaan",
    run: (_, ctx) => ctx.openMath() },
  { key: "ai", label: "Tanya AI", desc: "Tanya tentang bab ini", icon: ChatIcon, keywords: "tanya ai chat bantuan jelaskan",
    run: (e) => {
      e.commands.blur();
      openChat();
    } },
];

export function filterBlocks(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return BLOCKS;
  return BLOCKS.filter((b) => b.label.toLowerCase().includes(q) || b.keywords.split(" ").some((k) => k.startsWith(q)));
}

/** Pasang tautan pada teks terpilih; tanpa seleksi, alamatnya disisipkan sebagai teks bertautan. */
export function applyLink(editor: Editor, raw: string) {
  const url = raw.trim();
  if (!url || url === "https://") return;
  const href = /^[a-z]+:/i.test(url) ? url : `https://${url}`;
  if (!/^(https?|mailto):/i.test(href)) return;
  const chain = editor.chain().focus();
  if (editor.state.selection.empty && !editor.isActive("link")) chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href } }] }).run();
  else chain.extendMarkRange("link").setLink({ href }).run();
}
