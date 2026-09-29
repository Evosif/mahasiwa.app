import katex from "katex";
import { highlightCode, type HastNode } from "@/lib/code";
import { fixCodeMath } from "@/lib/chapters";

type Part = { tex?: undefined; text: string } | { tex: string; bare: boolean };

// Rumus bertanda: $$…$$, $…$ (aturan Pandoc: tidak diawali/diakhiri spasi, tidak diikuti angka), \[…\], \(…\)
const DELIMITED = /\$\$([\s\S]+?)\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g;
// Perintah LaTeX tanpa $ (AI kadang menulis "A \cap B" atau "\emptyset"): \nama + argumen {…} + sub/superskrip, atau \{ \} \|
const BARE = /\\(?:[a-zA-Z]+(?:\{(?:[^{}]|\{[^{}]*\})*\})*|[{}|])(?:[_^](?:\{[^{}]*\}|\w))*/g;

function splitBare(text: string, out: Part[]) {
  let last = 0;
  for (const m of text.matchAll(BARE)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ tex: m[0], bare: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
}

/** Potong teks jadi bagian biasa & rumus. */
function splitMath(text: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  for (const m of text.matchAll(DELIMITED)) {
    if (m.index > last) splitBare(text.slice(last, m.index), out);
    out.push({ tex: (m[1] ?? m[2] ?? m[3] ?? m[4]).trim(), bare: false });
    last = m.index + m[0].length;
  }
  if (last < text.length) splitBare(text.slice(last), out);
  return out;
}

function render(tex: string, bare: boolean) {
  try {
    // Perintah lepas yang bukan LaTeX sah (mis. jalur "C:\Users") tetap tampil sebagai teks biasa
    return katex.renderToString(tex, { throwOnError: bare, strict: false, output: "html" });
  } catch {
    return null;
  }
}

// Kode program: blok ```bahasa … ``` dan `kode pendek` (tidak diproses sebagai rumus, mis. "$x" di PHP)
const CODE = /```([\w+#.-]*)[^\S\n]*\n?([\s\S]*?)\n?```|`([^`\n]+)`/g;

/** Pohon hasil lowlight → <span class="hljs-…">. */
function Hast({ nodes }: { nodes: HastNode[] }) {
  return nodes.map((n, i) =>
    n.type === "text" ? (
      n.value
    ) : n.type === "element" ? (
      <span key={i} className={Array.isArray(n.properties?.className) ? n.properties.className.join(" ") : undefined}>
        <Hast nodes={n.children ?? []} />
      </span>
    ) : null,
  );
}

function MathOnly({ text }: { text: string }) {
  if (!/[$\\]/.test(text)) return <>{text}</>;
  return (
    <>
      {splitMath(text).map((p, i) => {
        if (p.tex === undefined) return <span key={i}>{p.text}</span>;
        const html = render(p.tex, p.bare);
        return html ? <span key={i} dangerouslySetInnerHTML={{ __html: html }} /> : <span key={i}>{p.tex}</span>;
      })}
    </>
  );
}

/**
 * Teks pendek tanpa format Markdown (soal & opsi kuis, pembahasan) yang bisa berisi rumus LaTeX dan kode program.
 * Beda dengan `InlineMarkdown`: "____", "*", atau "1." di soal tidak diubah jadi format.
 * Blok kode memakai <span> (bukan <pre>) karena teks ini sering berada di dalam <p> atau <button>.
 */
export function MathText({ text: raw }: { text: string }) {
  // Kode yang terlanjur ditulis AI sebagai rumus ($<head>$) → `kode`; isi `kode` yang sudah ada tidak disentuh
  const text = raw
    .split(/(```[\s\S]*?```|`[^`\n]+`)/)
    .map((part, i) => (i % 2 ? part : fixCodeMath(part)))
    .join("");
  if (!text.includes("`")) return <MathOnly text={text} />;
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(CODE)) {
    if (m.index > last) out.push(<MathOnly key={`t${last}`} text={text.slice(last, m.index)} />);
    out.push(
      m[3] !== undefined ? (
        <code key={`c${m.index}`} className="inline-code">
          {m[3]}
        </code>
      ) : (
        <span key={`c${m.index}`} className="code-snippet">
          <code className="hljs">
            <Hast nodes={highlightCode(m[2], m[1])} />
          </code>
        </span>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(<MathOnly key={`t${last}`} text={text.slice(last)} />);
  return <>{out}</>;
}
