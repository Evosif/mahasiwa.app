import { common, createLowlight } from "lowlight";
import dart from "highlight.js/lib/languages/dart";
import matlab from "highlight.js/lib/languages/matlab";

/** Tata bahasa pewarnaan kode: ±37 bahasa umum (Python, Java, C/C++, JS, SQL, …) + yang sering dipakai kuliah. */
export const CODE_GRAMMARS = { ...common, dart, matlab };
export const lowlight = createLowlight(CODE_GRAMMARS);

/** Pilihan bahasa di blok kode editor catatan; `value` = nama bahasa highlight.js. */
export const CODE_LANGUAGES = [
  { value: "", label: "Otomatis" },
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "java", label: "Java" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "php", label: "PHP" },
  { value: "go", label: "Go" },
  { value: "kotlin", label: "Kotlin" },
  { value: "swift", label: "Swift" },
  { value: "dart", label: "Dart" },
  { value: "rust", label: "Rust" },
  { value: "ruby", label: "Ruby" },
  { value: "r", label: "R" },
  { value: "matlab", label: "MATLAB" },
  { value: "sql", label: "SQL" },
  { value: "xml", label: "HTML/XML" },
  { value: "css", label: "CSS" },
  { value: "json", label: "JSON" },
  { value: "yaml", label: "YAML" },
  { value: "bash", label: "Terminal" },
  { value: "plaintext", label: "Teks biasa" },
];

const ALIASES: Record<string, string> = {
  js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript", py: "python", py3: "python",
  "c++": "cpp", cs: "csharp", "c#": "csharp", html: "xml", sh: "bash", shell: "bash", zsh: "bash", console: "bash",
  kt: "kotlin", rb: "ruby", rs: "rust", golang: "go", yml: "yaml", text: "plaintext", txt: "plaintext",
};
const EXTRA_LABELS: Record<string, string> = { html: "HTML", xml: "XML", shell: "Terminal", arduino: "Arduino", objectivec: "Objective-C", vbnet: "VB.NET" };

/** Nama bahasa untuk label di atas blok kode ("py" → "Python"); kosong bila tidak ada. */
export function codeLanguageLabel(lang?: string | null) {
  const key = (lang ?? "").trim().toLowerCase();
  if (!key) return "";
  if (EXTRA_LABELS[key]) return EXTRA_LABELS[key];
  const name = ALIASES[key] ?? key;
  return CODE_LANGUAGES.find((l) => l.value === name)?.label ?? key.charAt(0).toUpperCase() + key.slice(1);
}

type HastNode = { type: string; value?: string; properties?: { className?: unknown }; children?: HastNode[] };

/** Kode berwarna (span ber-class `hljs-*`) untuk teks pendek seperti soal kuis; bahasa tak dikenal → dideteksi otomatis. */
export function highlightCode(code: string, lang?: string | null) {
  const name = (lang ?? "").trim().toLowerCase();
  const known = name && lowlight.registered(ALIASES[name] ?? name);
  const tree = known ? lowlight.highlight(ALIASES[name] ?? name, code) : lowlight.highlightAuto(code);
  return tree.children as HastNode[];
}
export type { HastNode };
