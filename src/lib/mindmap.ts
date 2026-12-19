import { leadText, plainText } from "./chapters";

/** Simpul mind map. `chapter` hanya di peta Ringkasan (simpul bab → buka peta/baca bab itu). */
export type MindNode = { label: string; note?: string; chapter?: number; children?: MindNode[] };

/** Batas jumlah anak per tingkat (akar → cabang → ranting → daun) supaya peta tetap terbaca. */
const LIMITS = [8, 6, 5, 0];
const MAX_LABEL = 70;
const MAX_NOTE = 260;

/** Potong di batas kata + "…". */
function clip(text: string, max: number) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.lastIndexOf(" ", max);
  return t.slice(0, cut > max * 0.6 ? cut : max).replace(/[,.;:–-]+$/, "") + "…";
}

/** Label bersih: tanpa Markdown, nomor urut, atau titik dua di akhir. */
function label(raw: string) {
  return clip(
    plainText(raw)
      .replace(/\$+/g, "")
      .replace(/^(\d+[.)]|[a-z]\))\s+/, "")
      .replace(/[:：]\s*$/, ""),
    MAX_LABEL,
  );
}

/** Rapikan & batasi pohon (hasil AI atau data lama) sebelum disimpan/ditampilkan. */
export function cleanTree(node: MindNode, depth = 0): MindNode {
  const children = (node.children ?? [])
    .filter((c) => c && typeof c.label === "string" && plainText(c.label))
    .slice(0, LIMITS[depth] ?? 0)
    .map((c) => cleanTree(c, depth + 1));
  const note = typeof node.note === "string" ? clip(node.note.replace(/\s+/g, " "), MAX_NOTE) : "";
  return {
    label: label(node.label) || "Tanpa judul",
    ...(note ? { note } : {}),
    ...(Number.isInteger(node.chapter) ? { chapter: node.chapter } : {}),
    ...(children.length ? { children } : {}),
  };
}

// Bagian penutup catatan AI yang bukan konsep (lihat NOTE_STYLE di src/lib/study/notes.ts)
const SKIP_HEADING = /^(cek pemahaman|uji pemahaman|latihan|pertanyaan|refleksi|istilah penting|key terms|check your understanding|quick check)/i;

/**
 * Mind map langsung dari struktur catatan bab (tanpa AI): subjudul `###` = cabang, `####` = ranting,
 * poin daftar = daun. Dipakai untuk peta Ringkasan dan cadangan saat peta AI belum/gagal dibuat.
 */
export function outlineTree(title: string, body: string): MindNode {
  const root: MindNode = { label: title, note: leadText(body, 220), children: [] };
  let l1: MindNode | null = null;
  let l2: MindNode | null = null;
  let fenced = false;
  let skipping = false;
  let wantNote: MindNode | null = null; // paragraf pertama setelah subjudul jadi penjelasnya

  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced || /^\s*(\||\$\$)/.test(line)) continue;
    const h = /^(#{3,6})\s+(.+)$/.exec(line);
    if (h) {
      const node: MindNode = { label: label(h[2].replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, "")), children: [] };
      if (h[1].length === 3 || !l1) {
        skipping = SKIP_HEADING.test(node.label);
        if (skipping) continue;
        root.children!.push(node);
        l1 = node;
        l2 = null;
      } else {
        if (skipping) continue;
        l1.children!.push(node);
        l2 = node;
      }
      wantNote = node;
      continue;
    }
    if (skipping) continue;
    const bullet = /^(\s*)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
    if (bullet && bullet[1].length < 2) {
      const text = bullet[2].replace(/^\[[ x]\]\s*/i, "");
      const bold = /^\*\*(.+?)\*\*\s*[:：–\u2014-]?\s*(.*)$/.exec(text);
      const split = bold ? null : /^(.{2,60}?)\s*[:：–\u2014]\s+(.+)$/.exec(text);
      const leaf: MindNode = {
        label: label(bold?.[1] ?? split?.[1] ?? text),
        note: clip(plainText(bold?.[2] || split?.[2] || ""), MAX_NOTE) || undefined,
      };
      (l2 ?? l1 ?? root).children!.push(leaf);
      continue;
    }
    const para = line.trim().replace(/^>\s*/, "");
    if (wantNote && para) {
      wantNote.note = clip(plainText(para), MAX_NOTE);
      wantNote = null;
    }
  }
  return cleanTree(root);
}

/** Sidik jari singkat isi peta (kunci susunan simpul yang disimpan di perangkat). */
export function treeSignature(n: MindNode) {
  const s = JSON.stringify(n);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Peta Ringkasan satu materi: akar = judul materi, cabang = bab, ranting = cabang utama peta tiap bab. */
export function overviewTree(title: string, intro: string, chapters: { title: string; tree: MindNode }[]): MindNode {
  return {
    label: title,
    note: intro,
    children: chapters.map((c, i) => ({
      label: c.title,
      note: c.tree.note,
      chapter: i,
      children: (c.tree.children ?? []).map((b) => ({ label: b.label, note: b.note })),
    })),
  };
}
