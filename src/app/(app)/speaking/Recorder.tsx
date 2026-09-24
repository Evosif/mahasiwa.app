"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, RefreshCw, RotateCcw, Square } from "lucide-react";
import { Button, Card, ErrorText, Textarea } from "@/components/ui";
import { SpeakButton } from "@/components/Speak";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Mode = { key: string; label: string; desc: string };
const MAX_SECONDS = 180;
// Dipanggil hanya dari event handler/timer, bukan saat render.
const now = () => Date.now();

export function Recorder({ modes }: { modes: Mode[] }) {
  const router = useRouter();
  const [mode, setMode] = useState(modes[0].key);
  const [question, setQuestion] = useState("");
  const [loadingQ, setLoadingQ] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);

  async function newQuestion(m = mode) {
    setLoadingQ(true);
    setError("");
    try {
      const { question } = await api<{ question: string }>(`/api/speaking?mode=${m}`);
      setQuestion(question);
      reset();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingQ(false);
    }
  }

  function reset() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setBlob(null);
    setAudioUrl(null);
    setSeconds(0);
  }

  async function start() {
    setError("");
    reset();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const type = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: type });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const b = new Blob(chunks, { type });
        setBlob(b);
        setAudioUrl(URL.createObjectURL(b));
      };
      rec.start();
      recRef.current = rec;
      startedAt.current = now();
      setRecording(true);
      timerRef.current = setInterval(() => {
        const s = Math.floor((now() - startedAt.current) / 1000);
        setSeconds(s);
        if (s >= MAX_SECONDS) stop();
      }, 250);
    } catch {
      setError("Mikrofon tidak bisa diakses. Izinkan akses mikrofon di browser lalu coba lagi.");
    }
  }

  function stop() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recRef.current?.state === "recording") recRef.current.stop();
    setRecording(false);
  }

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  async function submit() {
    if (!blob) return;
    setSending(true);
    setError("");
    const form = new FormData();
    form.set("audio", new File([blob], blob.type.includes("mp4") ? "jawaban.mp4" : "jawaban.webm", { type: blob.type }));
    form.set("question", question);
    form.set("mode", mode);
    form.set("duration", String(seconds));
    try {
      const { id } = await api<{ id: string }>("/api/speaking", { method: "POST", body: form });
      router.push(`/speaking/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setSending(false);
    }
  }

  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <div className="grid gap-2 sm:grid-cols-3">
        {modes.map((m) => (
          <button
            key={m.key}
            onClick={() => {
              setMode(m.key);
              newQuestion(m.key);
            }}
            className={cn(
              "rounded-xl border bg-card p-3 text-left transition",
              mode === m.key ? "border-primary ring-2 ring-primary/15" : "border-line hover:border-primary/50",
            )}
          >
            <p className="text-sm font-semibold">{m.label}</p>
            <p className="mt-0.5 text-xs text-muted">{m.desc}</p>
          </button>
        ))}
      </div>

      <Card className="p-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Soal</p>
          <div className="flex items-center gap-1">
            {question && <SpeakButton text={question} label="Dengar" />}
            <Button variant="ghost" onClick={() => newQuestion()} loading={loadingQ} className="px-2 py-1 text-xs">
              {!loadingQ && <RefreshCw className="size-3.5" />} Soal baru
            </Button>
          </div>
        </div>
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={4}
          className="border-none bg-transparent px-0 text-xl leading-relaxed focus:ring-0"
          placeholder="Klik “Soal baru”, atau tulis pertanyaanmu sendiri…"
        />
      </Card>

      <div className="flex flex-col items-center rounded-2xl border border-line bg-card px-6 py-10 text-center">
        <p className={cn("text-5xl font-semibold tabular-nums", recording && "text-accent")}>{mmss}</p>
        <p className="mt-1 text-xs text-muted">{recording ? "Merekam… bicara dengan jelas" : `Idealnya 45 detik – 2 menit · maks ${MAX_SECONDS / 60} menit`}</p>

        <button
          onClick={recording ? stop : start}
          disabled={!question.trim() || sending}
          className={cn(
            "mt-6 grid size-20 place-items-center rounded-full transition disabled:opacity-40",
            recording
              ? "animate-pulse bg-accent text-white shadow-[0_0_0_10px_var(--accent-soft)]"
              : "bg-primary text-on-primary btn-3d hover:brightness-110 active:translate-y-0.5",
          )}
          aria-label={recording ? "Berhenti merekam" : "Mulai merekam"}
        >
          {recording ? <Square className="size-7 fill-current" /> : <Mic className="size-8" />}
        </button>
        {!question.trim() && <p className="mt-3 text-xs text-muted">Pilih atau tulis soal dulu.</p>}

        {audioUrl && !recording && (
          <div className="mt-8 w-full max-w-md space-y-4">
            <audio src={audioUrl} controls className="w-full" />
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={reset} disabled={sending}>
                <RotateCcw className="size-4" /> Ulangi
              </Button>
              <Button onClick={submit} loading={sending} disabled={seconds < 5}>
                {sending ? "Mendengarkan & menilai…" : "Nilai jawabanku"}
              </Button>
            </div>
          </div>
        )}
        <div className="mt-4 w-full max-w-md">
          <ErrorText>{error}</ErrorText>
        </div>
      </div>
      <p className="text-center text-xs text-muted">
        Rekaman hanya dikirim untuk ditranskripsi dan tidak disimpan. Penilaian pelafalan terbatas karena berbasis transkrip.
      </p>
    </div>
  );
}
