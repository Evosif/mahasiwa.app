"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { codeLanguageLabel } from "@/lib/code";

/** Tombol "Salin" di kepala blok kode. */
export function CopyCodeButton({ getText }: { getText: () => string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(getText().replace(/\n$/, ""));
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {}
      }}
      aria-label={done ? "Kode tersalin" : "Salin kode"}
      className="code-copy"
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" strokeWidth={1.8} />}
      {done ? "Tersalin" : "Salin"}
    </button>
  );
}

/** Blok kode di teks Markdown (catatan, jawaban AI, pembahasan): label bahasa + tombol salin; isinya sudah diwarnai rehype-highlight. */
export function CodeBlock({ lang, children }: { lang?: string; children: React.ReactNode }) {
  const pre = useRef<HTMLPreElement>(null);
  return (
    <div className="code-block not-prose">
      <div className="code-head">
        <span className="truncate">{codeLanguageLabel(lang) || "Kode"}</span>
        <CopyCodeButton getText={() => pre.current?.textContent ?? ""} />
      </div>
      <pre ref={pre}>{children}</pre>
    </div>
  );
}
