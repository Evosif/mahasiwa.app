"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, ErrorText, Input, Label, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Opt = { key: string; label: string };

export function WritingForm({ taskTypes, languages }: { taskTypes: Opt[]; languages: Opt[] }) {
  const router = useRouter();
  const [taskType, setTaskType] = useState("makalah");
  const [language, setLanguage] = useState("id");
  const [prompt, setPrompt] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>("/api/writing", { json: { taskType, language, prompt, text } });
      router.push(`/writing/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-5 p-6">
      <div className="flex flex-wrap gap-2">
        {languages.map((l) => (
          <button
            key={l.key}
            type="button"
            onClick={() => {
              setLanguage(l.key);
              if (l.key === "id" && taskType === "ielts") setTaskType("makalah");
            }}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition",
              language === l.key ? "border-primary bg-primary-soft text-primary" : "border-line text-muted hover:text-ink",
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
        <div>
          <Label htmlFor="type">Jenis tulisan</Label>
          <Select id="type" value={taskType} onChange={(e) => setTaskType(e.target.value)}>
            {taskTypes
              .filter((t) => language === "en" || t.key !== "ielts")
              .map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="prompt">Instruksi / topik tugas (opsional)</Label>
          <Input id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Contoh: Makalah tentang dampak media sosial terhadap remaja" />
        </div>
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <Label htmlFor="text">Tulisanmu</Label>
          <span className="text-xs tabular-nums text-muted">{words} kata</span>
        </div>
        <Textarea
          id="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={16}
          spellCheck={false}
          className="text-[15px] leading-7"
          placeholder={language === "id" ? "Tempel tulisanmu di sini…" : "Paste your writing here…"}
        />
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-xs text-muted">Penilaian AI bersifat latihan — gunakan untuk memperbaiki tulisan, bukan pengganti penilaian dosen.</p>
        <Button onClick={submit} loading={loading} disabled={words < 15}>
          {loading ? "Menilai tulisan…" : "Periksa tulisanku"}
        </Button>
      </div>
    </Card>
  );
}
