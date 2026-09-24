"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Target } from "lucide-react";
import { Button, ErrorText, IconChip, Label, Select } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { NewMaterialButton } from "@/components/NewMaterial";

type M = { id: string; title: string; subject: string };

export function QuizStarter({ materials }: { materials: M[] }) {
  const router = useRouter();
  const [materialId, setMaterialId] = useState(materials[0]?.id ?? "");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("sedang");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setLoading(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>(`/api/materials/${materialId}/quiz`, { json: { count, difficulty } });
      router.push(`/kuis/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const pill = (on: boolean) =>
    cn("flex-1 rounded-xl border py-2.5 text-sm font-semibold transition", on ? "border-primary bg-primary-soft text-primary" : "border-line text-muted hover:text-ink");

  return (
    <div className="rounded-2xl border border-primary/40 bg-card p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <IconChip>
          <Target className="size-5" />
        </IconChip>
        <div>
          <p className="text-lg font-bold">Kerjakan Kuis</p>
          <p className="text-sm text-muted">Soal pilihan ganda + pembahasan, dibuat dari materimu</p>
        </div>
      </div>

      {materials.length === 0 ? (
        <p className="mt-5 text-sm text-muted">
          Belum ada materi yang siap.{" "}
          <NewMaterialButton className="font-semibold text-primary">Upload materi dulu →</NewMaterialButton>
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          <div>
            <Label htmlFor="mat">Materi</Label>
            <Select id="mat" value={materialId} onChange={(e) => setMaterialId(e.target.value)}>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.subject ? `${m.subject} — ` : ""}
                  {m.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Jumlah soal</Label>
              <div className="flex gap-2">
                {[5, 10, 20].map((n) => (
                  <button key={n} type="button" onClick={() => setCount(n)} className={pill(count === n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Tingkat kesulitan</Label>
              <div className="flex gap-2">
                {["mudah", "sedang", "sulit"].map((d) => (
                  <button key={d} type="button" onClick={() => setDifficulty(d)} className={cn(pill(difficulty === d), "capitalize")}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <ErrorText>{error}</ErrorText>
          <Button onClick={start} loading={loading} disabled={!materialId} className="w-full py-3 text-base">
            {loading ? "Menyusun soal…" : "Mulai Kuis"}
          </Button>
        </div>
      )}
    </div>
  );
}
