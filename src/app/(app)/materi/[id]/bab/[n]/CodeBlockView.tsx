"use client";

import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { Dropdown } from "@/components/Dropdown";
import { CopyCodeButton } from "@/components/CodeBlock";
import { CODE_LANGUAGES, codeLanguageLabel, lowlight } from "@/lib/code";

/**
 * Blok kode di catatan bab: kode diwarnai sesuai bahasanya (lowlight), di kepala ada pilihan bahasa
 * (hanya saat mengubah catatan; saat membaca cukup labelnya) dan tombol salin, seperti Notion.
 */
function CodeBlockView({ node, updateAttributes }: ReactNodeViewProps) {
  const lang: string = node.attrs.language ?? "";
  const known = CODE_LANGUAGES.some((l) => l.value === lang);
  const options = known ? CODE_LANGUAGES : [...CODE_LANGUAGES, { value: lang, label: codeLanguageLabel(lang) }];

  return (
    <NodeViewWrapper className="code-block not-prose">
      <div className="code-head" contentEditable={false} data-code-head>
        <span className="code-lang-label truncate">{codeLanguageLabel(lang) || "Kode"}</span>
        <div className="code-lang-pick w-36">
          <Dropdown
            aria-label="Bahasa kode"
            value={lang}
            onChange={(v) => updateAttributes({ language: v || null })}
            options={options}
            className="h-7 rounded-lg px-2 text-xs font-semibold text-muted hover:text-ink"
          />
        </div>
        <CopyCodeButton getText={() => node.textContent} />
      </div>
      <pre>
        <NodeViewContent<"code"> as="code" className={lang ? `hljs language-${lang}` : "hljs"} />
      </pre>
    </NodeViewWrapper>
  );
}

export const CodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    // Klik/ketik di kepala blok (pilihan bahasa, salin) tidak diproses editor
    return ReactNodeViewRenderer(CodeBlockView, {
      stopEvent: ({ event }) => !!(event.target as HTMLElement | null)?.closest?.("[data-code-head]"),
    });
  },
}).configure({ lowlight, defaultLanguage: null });
