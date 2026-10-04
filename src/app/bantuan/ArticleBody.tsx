import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

type Hast = { type: string; value?: string; children?: Hast[] };
const textOf = (n?: Hast): string => (n?.type === "text" ? (n.value ?? "") : (n?.children ?? []).map(textOf).join(""));

// Tautan internal ("/profil") tetap di tab yang sama; `> ...` = catatan bergaris kiri oranye, `> **Penting:** ...` = garis kuning.
const components: Components = {
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
  blockquote: ({ node, children }) => {
    const warn = /^\s*Penting:/.test(textOf(node as Hast));
    return (
      <div
        className={cn(
          "not-prose my-6 border-l-4 py-0.5 pl-4 text-[15px] leading-relaxed text-ink [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_p+p]:mt-2",
          warn ? "border-sun" : "border-primary",
        )}
      >
        {children}
      </div>
    );
  },
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

/** Isi artikel bantuan (Markdown dari src/lib/help.ts) dengan gaya bacaan aplikasi; daftar bernomor tampil sebagai langkah. */
export function ArticleBody({ md, className }: { md: string; className?: string }) {
  return (
    <div className={cn("help-prose prose max-w-none prose-table:text-sm", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {md}
      </ReactMarkdown>
    </div>
  );
}
