import "server-only";
import { readFile, stat } from "node:fs/promises";
import JSZip from "jszip";
import { DOMParser } from "@xmldom/xmldom";
import { memo } from "./memo";

/**
 * Pembaca PPTX sederhana untuk halaman Dokumen: posisi kotak teks, gambar, dan tabel tiap slide (dalam pecahan 0–1
 * ukuran slide) supaya slide bisa ditampilkan mirip aslinya tanpa layanan luar. Bentuk rumit (SmartArt, grafik)
 * dilewati; gambar EMF/WMF (tidak bisa tampil di browser) juga dilewati.
 */
export type SlideRun = { t: string; b?: boolean; i?: boolean; u?: boolean; sz?: number; color?: string };
export type SlidePara = { runs: SlideRun[]; align?: "l" | "ctr" | "r" | "just"; level: number; bullet: boolean };
type Box = { x: number; y: number; w: number; h: number };
export type SlideShape =
  | (Box & { kind: "text"; paras: SlidePara[]; anchor: "t" | "ctr" | "b"; fill?: string; title: boolean })
  | (Box & { kind: "image"; media: string })
  | (Box & { kind: "table"; rows: string[][] });
export type Slide = { bg: string; shapes: SlideShape[] };
export type Deck = { width: number; height: number; slides: Slide[]; fonts: { title: string; body: string } };

// xmldom memakai tipe DOM standar
type XmlElement = Element;

const WEB_IMAGE = /\.(png|jpe?g|gif|webp|svg|bmp)$/i;
const A = "http://schemas.openxmlformats.org/drawingml/2006/main";
const P = "http://schemas.openxmlformats.org/presentationml/2006/main";
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const parse = (xml: string) => new DOMParser().parseFromString(xml, "text/xml");
const kids = (el: XmlElement, ns: string, name: string) => Array.from(el.childNodes).filter((n): n is XmlElement => n.nodeType === 1 && (n as XmlElement).namespaceURI === ns && (n as XmlElement).localName === name);
const kid = (el: XmlElement | undefined, ns: string, name: string) => (el ? kids(el, ns, name)[0] : undefined);
const deep = (el: XmlElement | undefined, ns: string, name: string) => (el ? (Array.from(el.getElementsByTagNameNS(ns, name)) as XmlElement[]) : []);
const num = (v: string | null | undefined, d = 0) => (v == null || v === "" ? d : Number(v));

/** Gabungkan path relatif rels ("../media/a.png") dengan folder berkasnya. */
function resolve(base: string, target: string) {
  if (target.startsWith("/")) return target.slice(1);
  const parts = base.split("/").slice(0, -1);
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

async function rels(zip: JSZip, file: string) {
  const path = file.replace(/([^/]+)$/, "_rels/$1.rels");
  const xml = await zip.file(path)?.async("string");
  const map = new Map<string, { target: string; type: string }>();
  if (!xml) return map;
  for (const r of Array.from(parse(xml).getElementsByTagName("Relationship"))) {
    map.set(r.getAttribute("Id") ?? "", { target: resolve(file, r.getAttribute("Target") ?? ""), type: r.getAttribute("Type") ?? "" });
  }
  return map;
}

type Xfrm = { x: number; y: number; w: number; h: number };
function xfrmOf(el: XmlElement | undefined): Xfrm | null {
  if (!el) return null;
  const off = kid(el, A, "off");
  const ext = kid(el, A, "ext");
  if (!off || !ext) return null;
  return { x: num(off.getAttribute("x")), y: num(off.getAttribute("y")), w: num(ext.getAttribute("cx")), h: num(ext.getAttribute("cy")) };
}

/** Posisi placeholder (judul, isi, …) dari layout/master, untuk kotak slide yang tidak menyebut posisinya sendiri. */
function placeholders(doc: Document | undefined) {
  const map = new Map<string, Xfrm>();
  if (!doc) return map;
  for (const sp of deep(doc.documentElement as unknown as XmlElement, P, "sp")) {
    const ph = deep(sp, P, "ph")[0];
    const x = xfrmOf(kid(kid(sp, P, "spPr"), A, "xfrm"));
    if (!ph || !x) continue;
    const type = ph.getAttribute("type") || "body";
    const idx = ph.getAttribute("idx");
    if (!map.has(`t:${type}`)) map.set(`t:${type}`, x);
    if (idx && !map.has(`i:${idx}`)) map.set(`i:${idx}`, x);
  }
  return map;
}

function colorOf(el: XmlElement | undefined) {
  const c = kid(kid(el, A, "solidFill"), A, "srgbClr")?.getAttribute("val");
  return c ? `#${c}` : undefined;
}

function textBody(body: XmlElement, isTitle: boolean, isBody: boolean): { paras: SlidePara[]; anchor: "t" | "ctr" | "b" } {
  const bodyPr = kid(body, A, "bodyPr");
  const scale = num(kid(bodyPr, A, "normAutofit")?.getAttribute("fontScale"), 100000) / 100000;
  const anchorAttr = bodyPr?.getAttribute("anchor");
  const anchor = anchorAttr === "ctr" || anchorAttr === "b" ? anchorAttr : isTitle ? "ctr" : "t";
  const paras: SlidePara[] = [];
  for (const p of kids(body, A, "p")) {
    const pPr = kid(p, A, "pPr");
    const level = num(pPr?.getAttribute("lvl"));
    const algn = pPr?.getAttribute("algn");
    const explicit = kid(pPr, A, "buChar") || kid(pPr, A, "buAutoNum");
    const none = kid(pPr, A, "buNone");
    const runs: SlideRun[] = [];
    for (const r of Array.from(p.childNodes).filter((n): n is XmlElement => n.nodeType === 1)) {
      if (r.localName === "br") runs.push({ t: "\n" });
      if (r.localName !== "r" && r.localName !== "fld") continue;
      const t = kid(r, A, "t")?.textContent ?? "";
      if (!t) continue;
      const rPr = kid(r, A, "rPr");
      const sz = rPr?.getAttribute("sz");
      runs.push({
        t,
        b: rPr?.getAttribute("b") === "1" || undefined,
        i: rPr?.getAttribute("i") === "1" || undefined,
        u: (!!rPr?.getAttribute("u") && rPr.getAttribute("u") !== "none") || undefined,
        sz: sz ? (Number(sz) / 100) * scale : undefined,
        color: colorOf(rPr),
      });
    }
    paras.push({
      runs,
      level,
      align: algn === "ctr" || algn === "r" || algn === "just" ? algn : undefined,
      bullet: !none && !!runs.length && (!!explicit || (isBody && !isTitle)),
    });
  }
  return { paras, anchor };
}

async function parseDeck(buffer: Buffer): Promise<Deck> {
  const zip = await JSZip.loadAsync(buffer);
  const presPath = "ppt/presentation.xml";
  const pres = parse((await zip.file(presPath)?.async("string")) ?? "<p/>");
  const size = pres.getElementsByTagNameNS(P, "sldSz")[0];
  const width = num(size?.getAttribute("cx"), 12192000);
  const height = num(size?.getAttribute("cy"), 6858000);
  const presRels = await rels(zip, presPath);
  const order = Array.from(pres.getElementsByTagNameNS(P, "sldId")).map((s) => presRels.get(s.getAttributeNS(R, "id") ?? "")?.target).filter((t): t is string => !!t);

  const layoutCache = new Map<string, Promise<{ ph: Map<string, Xfrm>; masterPh: Map<string, Xfrm> }>>();
  const layoutInfo = (path: string) => {
    let hit = layoutCache.get(path);
    if (!hit) {
      hit = (async () => {
        const xml = await zip.file(path)?.async("string");
        const doc = xml ? parse(xml) : undefined;
        const master = [...(await rels(zip, path)).values()].find((r) => r.type.endsWith("/slideMaster"))?.target;
        const mxml = master ? await zip.file(master)?.async("string") : undefined;
        return { ph: placeholders(doc as unknown as Document), masterPh: placeholders((mxml ? parse(mxml) : undefined) as unknown as Document) };
      })();
      layoutCache.set(path, hit);
    }
    return hit;
  };

  const slides: Slide[] = [];
  for (const path of order) {
    const xml = await zip.file(path)?.async("string");
    if (!xml) continue;
    const doc = parse(xml);
    const r = await rels(zip, path);
    const layout = [...r.values()].find((x) => x.type.endsWith("/slideLayout"))?.target;
    const lay = layout ? await layoutInfo(layout) : { ph: new Map<string, Xfrm>(), masterPh: new Map<string, Xfrm>() };
    const shapes: SlideShape[] = [];
    const frac = (x: Xfrm): Box => ({ x: x.x / width, y: x.y / height, w: x.w / width, h: x.h / height });

    const bgPr = deep(doc.documentElement as unknown as XmlElement, P, "bgPr")[0];
    const bg = colorOf(bgPr) ?? "#ffffff";
    const bgBlip = deep(bgPr, A, "blip")[0]?.getAttributeNS(R, "embed");
    const bgMedia = bgBlip ? r.get(bgBlip)?.target : undefined;
    if (bgMedia && WEB_IMAGE.test(bgMedia)) shapes.push({ kind: "image", x: 0, y: 0, w: 1, h: 1, media: bgMedia });

    // Posisi anak grup dipetakan dari koordinat grup ke koordinat slide
    type Map2 = (x: Xfrm) => Xfrm;
    const walk = (tree: XmlElement, map: Map2) => {
      for (const el of Array.from(tree.childNodes).filter((n): n is XmlElement => n.nodeType === 1)) {
        if (el.localName === "sp") {
          const ph = deep(kid(el, P, "nvSpPr"), P, "ph")[0];
          const type = ph ? ph.getAttribute("type") || "body" : "";
          const idx = ph?.getAttribute("idx");
          const own = xfrmOf(kid(kid(el, P, "spPr"), A, "xfrm"));
          const inherited = ph
            ? (idx && (lay.ph.get(`i:${idx}`) ?? lay.masterPh.get(`i:${idx}`))) || lay.ph.get(`t:${type}`) || lay.masterPh.get(`t:${type}`)
            : undefined;
          const x = own ?? inherited;
          const body = kid(el, P, "txBody");
          if (!x || !body) continue;
          const isTitle = type === "title" || type === "ctrTitle";
          const { paras, anchor } = textBody(body, isTitle, !!ph && (type === "body" || type === "obj" || (!ph.getAttribute("type") && !!idx)));
          if (!paras.some((p) => p.runs.some((run) => run.t.trim()))) continue;
          shapes.push({ kind: "text", ...frac(map(x)), paras, anchor, title: isTitle, fill: colorOf(kid(el, P, "spPr")) });
        } else if (el.localName === "pic") {
          const x = xfrmOf(kid(kid(el, P, "spPr"), A, "xfrm"));
          const embed = deep(kid(el, P, "blipFill"), A, "blip")[0]?.getAttributeNS(R, "embed");
          const media = embed ? r.get(embed)?.target : undefined;
          if (x && media && WEB_IMAGE.test(media)) shapes.push({ kind: "image", ...frac(map(x)), media });
        } else if (el.localName === "graphicFrame") {
          const x = xfrmOf(kid(el, P, "xfrm"));
          const tbl = deep(el, A, "tbl")[0];
          if (x && tbl) {
            const rows = deep(tbl, A, "tr").map((tr) => deep(tr, A, "tc").map((tc) => deep(tc, A, "t").map((t) => t.textContent ?? "").join(" ").trim()));
            shapes.push({ kind: "table", ...frac(map(x)), rows });
          }
        } else if (el.localName === "grpSp") {
          const g = kid(kid(el, P, "grpSpPr"), A, "xfrm");
          const off = xfrmOf(g);
          const chOff = kid(g, A, "chOff");
          const chExt = kid(g, A, "chExt");
          if (!off || !chOff || !chExt) {
            walk(el, map);
            continue;
          }
          const cx = num(chOff.getAttribute("x"));
          const cy = num(chOff.getAttribute("y"));
          const sx = off.w / (num(chExt.getAttribute("cx"), 1) || 1);
          const sy = off.h / (num(chExt.getAttribute("cy"), 1) || 1);
          walk(el, (c) => map({ x: off.x + (c.x - cx) * sx, y: off.y + (c.y - cy) * sy, w: c.w * sx, h: c.h * sy }));
        }
      }
    };
    const spTree = deep(doc.documentElement as unknown as XmlElement, P, "spTree")[0];
    if (spTree) walk(spTree, (x) => x);
    slides.push({ bg, shapes });
  }
  // Font tema (judul & isi) supaya huruf slide mirip aslinya
  const theme = (await zip.file("ppt/theme/theme1.xml")?.async("string")) ?? "";
  const face = (tag: string) => new RegExp(`<a:${tag}>\\s*<a:latin typeface="([^"]+)"`).exec(theme)?.[1] ?? "";
  return { width, height, slides, fonts: { title: face("majorFont"), body: face("minorFont") } };
}

/** File PPTX di disk (di-cache 10 menit per path + waktu ubah). */
async function zipKey(path: string) {
  const s = await stat(path);
  return `${path}:${s.mtimeMs}`;
}

export async function loadDeck(path: string) {
  return memo(`pptx:${await zipKey(path)}`, 10 * 60_000, async () => parseDeck(await readFile(path)));
}

/** Satu gambar dari dalam PPTX (untuk slide), dibatasi ke folder media. */
export async function loadMedia(path: string, media: string) {
  if (!/^ppt\/media\/[\w.-]+$/.test(media) || !WEB_IMAGE.test(media)) return null;
  const zip = await memo(`pptxzip:${await zipKey(path)}`, 10 * 60_000, async () => JSZip.loadAsync(await readFile(path)));
  return (await zip.file(media)?.async("uint8array")) ?? null;
}
