"use client";

import { useRef, useState } from "react";
import { ArrowRight, Languages, SpellCheck, Repeat2, Quote, AlignLeft } from "lucide-react";
import { Button, Card, ErrorText, Textarea } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/utils";

type Tool = { key: string; label: string; placeholder: string };
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  parafrase: Repeat2,
  ejaan: SpellCheck,
  terjemah: Languages,
  sitasi: Quote,
  ringkas: AlignLeft,
};

export function Tools({ tools }: { tools: Tool[] }) {
  const [tool, setTool] = useState(tools[0].key);
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const current = tools.find((t) => t.key === tool)!;

  async function run() {
    if (!text.trim() || busy) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);
    setError("");
    setOut("");
    try {
      const res = await fetch("/api/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, text }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Gagal memproses");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setOut((o) => o + chunk);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {tools.map((t) => {
          const Icon = ICONS[t.key] ?? Repeat2;
          return (
            <button
              key={t.key}
              onClick={() => {
                setTool(t.key);
                setOut("");
              }}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition",
                tool === t.key ? "border-primary-ink bg-primary text-on-primary" : "border-line bg-card hover:border-primary/50",
              )}
            >
              <Icon className="size-4" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col p-0">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run();
            }}
            placeholder={current.placeholder}
            className="min-h-72 flex-1 resize-none rounded-b-none border-none bg-transparent p-5 text-[15px] focus:ring-0"
          />
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            <span className="text-xs text-muted">{text.length}/8000 · Ctrl+Enter</span>
            <Button onClick={run} loading={busy} disabled={!text.trim()}>
              {current.label} {!busy && <ArrowRight className="size-4" />}
            </Button>
          </div>
        </Card>

        <Card className="min-h-72 p-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Hasil</p>
            {out && !busy && <CopyButton text={out} />}
          </div>
          <ErrorText>{error}</ErrorText>
          {out ? (
            <Markdown className="prose-sm">{out}</Markdown>
          ) : (
            <p className="pt-10 text-center text-sm text-muted">{busy ? "Sedang memproses…" : "Hasil akan muncul di sini."}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
