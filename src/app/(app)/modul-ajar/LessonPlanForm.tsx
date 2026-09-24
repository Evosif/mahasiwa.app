"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, ErrorText, Input, Label, Select, Textarea } from "@/components/ui";
import { Markdown } from "@/components/Markdown";

type Props = { grades: string[]; subjects: string[]; approaches: string[] };

export function LessonPlanForm({ grades, subjects, approaches }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOut("");
    try {
      const res = await fetch("/api/lesson-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Gagal membuat modul");
      const id = res.headers.get("X-Id");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setOut((o) => o + chunk);
      }
      router.push(`/modul-ajar/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (busy || out)
    return (
      <Card className="p-6 sm:p-8">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">{busy ? "Menyusun modul ajar…" : "Selesai"}</p>
        <Markdown className="prose-sm">{out || "…"}</Markdown>
        <ErrorText>{error}</ErrorText>
      </Card>
    );

  return (
    <Card className="p-6">
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="topic">Topik / materi</Label>
          <Input id="topic" name="topic" required minLength={3} placeholder="Contoh: Sistem pencernaan manusia · Descriptive text · Pecahan senilai" />
        </div>
        <div>
          <Label htmlFor="grade">Jenjang / kelas</Label>
          <Select id="grade" name="grade" defaultValue="SMP kelas VII">
            {grades.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="subject">Mata pelajaran</Label>
          <Input id="subject" name="subject" list="subjects" required defaultValue="Bahasa Inggris" placeholder="Matematika, IPA, PAI…" />
          <datalist id="subjects">
            {subjects.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="approach">Pendekatan / model</Label>
          <Select id="approach" name="approach">
            {approaches.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="duration">Alokasi waktu</Label>
          <Input id="duration" name="duration" defaultValue="2 × 40 menit" required />
        </div>
        <div>
          <Label htmlFor="meetings">Jumlah pertemuan</Label>
          <Select id="meetings" name="meetings" defaultValue="1">
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} pertemuan
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="notes">Catatan tambahan (opsional)</Label>
          <Textarea
            id="notes"
            name="notes"
            rows={3}
            placeholder="Contoh: untuk microteaching 15 menit, siswa pasif, pakai media gambar & game, sekolah tanpa proyektor…"
          />
        </div>
        <div className="sm:col-span-2">
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="mt-1">
            Susun modul ajar
          </Button>
        </div>
      </form>
    </Card>
  );
}
