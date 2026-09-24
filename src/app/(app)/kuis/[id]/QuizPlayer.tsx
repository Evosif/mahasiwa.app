"use client";

import { useState } from "react";
import { CheckCircle2, RotateCw, Trophy, XCircle } from "lucide-react";
import { Button, Card, ErrorText } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Q = { question: string; options: string[]; answerIndex: number; explanation: string };

export function QuizPlayer({ id, questions }: { id: string; questions: Q[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState<{ score: number; total: number; xp: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const answered = answers.filter((a) => a !== null).length;

  async function submit() {
    setLoading(true);
    setError("");
    try {
      setResult(await api(`/api/quiz/${id}/attempt`, { json: { answers } }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setAnswers(questions.map(() => null));
    setResult(null);
    setCurrent(0);
  }

  if (result) {
    const pct = Math.round((result.score / result.total) * 100);
    return (
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center gap-6 p-6">
          <div className={cn("grid size-24 place-items-center rounded-full text-2xl font-extrabold text-white", pct >= 70 ? "bg-primary" : pct >= 50 ? "bg-sun" : "bg-danger")}>
            {pct}%
          </div>
          <div className="flex-1">
            <p className="flex items-center gap-2 text-xl font-bold">
              <Trophy className="size-5 text-sun" /> Skor {result.score}/{result.total}
            </p>
            <p className="text-sm text-muted">
              {pct >= 80 ? "Luar biasa! Kamu sudah menguasai materi ini." : pct >= 60 ? "Bagus! Pelajari lagi pembahasan soal yang salah." : "Tetap semangat — baca pembahasan di bawah lalu coba lagi."}{" "}
              +{result.xp} XP
            </p>
          </div>
          <Button variant="secondary" onClick={reset}>
            <RotateCw className="size-4" /> Ulangi kuis
          </Button>
        </Card>
        {questions.map((q, i) => {
          const correct = answers[i] === q.answerIndex;
          return (
            <Card key={i}>
              <p className="flex gap-2 font-semibold">
                {correct ? <CheckCircle2 className="size-5 shrink-0 text-primary" /> : <XCircle className="size-5 shrink-0 text-danger" />}
                {i + 1}. {q.question}
              </p>
              <ul className="mt-3 space-y-1.5">
                {q.options.map((o, j) => (
                  <li
                    key={j}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm",
                      j === q.answerIndex && "border-primary bg-primary-soft",
                      j === answers[i] && j !== q.answerIndex && "border-danger/40 bg-danger-soft",
                    )}
                  >
                    {String.fromCharCode(65 + j)}. {o}
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-lg bg-paper p-3 text-sm">
                <span className="font-semibold">Pembahasan: </span>
                {q.explanation}
              </p>
            </Card>
          );
        })}
      </div>
    );
  }

  const q = questions[current];
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={cn(
              "size-8 rounded-lg text-xs font-bold",
              i === current ? "bg-primary text-on-primary" : answers[i] !== null ? "bg-primary-soft text-primary" : "border",
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <Card className="p-6">
        <p className="text-xs font-semibold text-primary">
          Soal {current + 1} dari {questions.length}
        </p>
        <p className="mt-2 text-lg font-semibold">{q.question}</p>
        <div className="mt-5 space-y-2">
          {q.options.map((o, j) => (
            <button
              key={j}
              onClick={() => setAnswers((a) => a.map((v, k) => (k === current ? j : v)))}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                answers[current] === j ? "border-primary bg-primary-soft" : "hover:border-primary/50",
              )}
            >
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold", answers[current] === j && "border-primary bg-primary text-on-primary")}>
                {String.fromCharCode(65 + j)}
              </span>
              {o}
            </button>
          ))}
        </div>
        <div className="mt-6 flex justify-between">
          <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>
            Sebelumnya
          </Button>
          {current < questions.length - 1 ? (
            <Button onClick={() => setCurrent((c) => c + 1)}>Berikutnya</Button>
          ) : (
            <Button onClick={submit} loading={loading} disabled={answered < questions.length}>
              Kumpulkan ({answered}/{questions.length})
            </Button>
          )}
        </div>
        <div className="mt-3"><ErrorText>{error}</ErrorText></div>
      </Card>
    </div>
  );
}
