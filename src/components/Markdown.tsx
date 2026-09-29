import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { cn } from "@/lib/utils";
import { normalizeMath } from "@/lib/chapters";
import { CODE_GRAMMARS } from "@/lib/code";
import { CodeBlock } from "./CodeBlock";

type MdNode = { type: string; value?: string; children?: MdNode[]; data?: Record<string, unknown> };

/** Format dari editor catatan bab: `++teks++` → <u>, `==teks==` → <mark> (sorotan). */
function inlineMarks(node: MdNode) {
  if (!node.children) return;
  node.children = node.children.flatMap((child): MdNode[] => {
    if (child.type !== "text" || !/\+\+|==/.test(child.value ?? "")) {
      inlineMarks(child);
      return [child];
    }
    return (child.value ?? "")
      .split(/(\+\+[^+\n]+?\+\+|==[^=\n]+?==)/)
      .filter(Boolean)
      .map((part): MdNode => {
        const tag = part.startsWith("++") && part.endsWith("++") ? "u" : part.startsWith("==") && part.endsWith("==") && part.length > 4 ? "mark" : null;
        return tag ? { type: "emphasis", data: { hName: tag }, children: [{ type: "text", value: part.slice(2, -2) }] } : { type: "text", value: part };
      });
  });
}
const remarkInlineMarks = () => (tree: MdNode) => inlineMarks(tree);

type HastNode = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[] };

/**
 * Catat bahasa yang ditulis di blok kode (```python) sebagai `data-lang` pada <pre> sebelum diwarnai:
 * blok tanpa bahasa ikut dideteksi otomatis oleh rehype-highlight, tapi tebakannya (mis. SQL → CSS) jangan jadi label.
 */
function tagCodeLang(node: HastNode) {
  for (const child of node.children ?? []) {
    if (child.tagName !== "pre") {
      tagCodeLang(child);
      continue;
    }
    const cls = child.children?.find((c) => c.tagName === "code")?.properties?.className;
    const lang = Array.isArray(cls) ? cls.map(String).find((c) => c.startsWith("language-"))?.slice(9) : undefined;
    child.properties = { ...child.properties, dataLang: lang ?? "" };
  }
}
const rehypeCodeLang = () => (tree: HastNode) => tagCodeLang(tree);

// Tabel lebar di-scroll ke samping (tidak terpotong di HP); tautan dibuka di tab baru agar tidak keluar dari materi.
// Blok kode diwarnai sesuai bahasanya (rehype-highlight) dan diberi label bahasa + tombol salin.
const components: Components = {
  pre: ({ children, node }) => <CodeBlock lang={String(node?.properties?.dataLang ?? "")}>{children}</CodeBlock>,
  table: ({ children, className }) => (
    <div className="overflow-x-auto">
      <table className={className}>{children}</table>
    </div>
  ),
  a: ({ children, href, title }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

/** Teks bacaan: ukuran & lebar baris mengikuti Pengaturan Tampilan (--reading-size / --reading-width di globals.css). */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("prose max-w-[var(--reading-width)] prose-table:text-sm", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkInlineMarks]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }], rehypeCodeLang, [rehypeHighlight, { languages: CODE_GRAMMARS, detect: true }]]}
        components={components}
      >
        {normalizeMath(children)}
      </ReactMarkdown>
    </div>
  );
}

const inlineComponents: Components = { ...components, p: ({ children }) => <>{children}</> };

/** Teks pendek satu baris (petunjuk, label) yang bisa berisi rumus $...$; tanpa pembungkus paragraf. */
export function InlineMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]} components={inlineComponents}>
      {normalizeMath(children)}
    </ReactMarkdown>
  );
}
