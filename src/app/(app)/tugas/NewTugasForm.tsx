"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp } from "lucide-react";
import { Button, Card, ErrorText, Label, Textarea } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { TUGAS_MODES } from "./modes";

export function NewTugasForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState("");
  const [answer, setAnswer] = useState("");
  const [mode, setMode] = useState<string>("pemandu");
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  async function readFile(file: File) {
    setReading(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      const { text } = await api<{ text: string }>("/api/extract", { method: "POST", body: form });
      setProblem((p) => (p ? p + "\n\n" : "") + text);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setReading(false);
    }
  }

  async function start() {
    if (problem.trim().length < 10) return setError("Tulis soal tugas minimal 10 karakter");
    if (mode === "periksa" && !answer.trim()) return setError("Tulis jawabanmu untuk diperiksa");
    setLoading(true);
    setError("");
    const message =
      mode === "periksa"
        ? `Ini jawaban saya:\n\n${answer}`
        : mode === "penjelasan"
          ? "Tolong jelaskan penyelesaian soal ini secara lengkap."
          : "Bantu saya memahami dan mengerjakan soal ini langkah demi langkah.";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "tugas", problem, mode, message }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Gagal memulai");
      const id = res.headers.get("X-Thread-Id");
      // Tunggu jawaban pertama selesai tersimpan, lalu buka percakapan.
      await res.text();
      router.push(`/tugas/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-5">
      <div>
        <div className="mb-1 flex items-center justify-between">
          <Label htmlFor="problem">Soal / instruksi tugas</Label>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1 text-xs font-semibold text-primary"
            disabled={reading}
          >
            <FileUp className="size-3.5" /> {reading ? "Membaca file…" : "Ambil dari file"}
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.avif"
            onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])}
          />
        </div>
        <Textarea
          id="problem"
          rows={8}
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="Contoh: Sebuah perusahaan memiliki fungsi biaya C(x) = 2x² + 10x + 500. Tentukan biaya marginal saat x = 20 dan interpretasikan hasilnya."
        />
      </div>

      <div>
        <Label>Mode bantuan</Label>
        <div className="grid gap-2 sm:grid-cols-3">
          {TUGAS_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              className={cn(
                "rounded-xl border p-3 text-left transition",
                mode === m.key ? "border-primary bg-primary-soft" : "hover:border-primary/50",
              )}
            >
              <m.icon className="size-5 text-primary" />
              <p className="mt-2 text-sm font-semibold">{m.label}</p>
              <p className="mt-0.5 text-xs text-muted">{m.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {mode === "periksa" && (
        <div>
          <Label htmlFor="answer">Jawabanmu</Label>
          <Textarea id="answer" rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Tulis jawaban yang ingin diperiksa…" />
        </div>
      )}

      <ErrorText>{error}</ErrorText>
      <Button onClick={start} loading={loading}>
        {loading ? "AI sedang menganalisis soal…" : "Mulai"}
      </Button>
      <p className="text-xs text-muted">
        💡 Gunakan AI sebagai tutor, bukan joki. Pahami langkahnya dan tulis jawaban dengan kata-katamu sendiri.
      </p>
    </Card>
  );
}
