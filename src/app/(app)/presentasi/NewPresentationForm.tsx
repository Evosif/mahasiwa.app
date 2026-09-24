"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { SLIDE_THEMES } from "@/lib/themes";

export function NewPresentationForm({ materials, defaultMaterialId }: { materials: { id: string; title: string }[]; defaultMaterialId?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>("/api/presentations", { json: Object.fromEntries(new FormData(e.currentTarget)) });
      router.push(`/presentasi/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <Card>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="topic">Topik presentasi</Label>
          <Input id="topic" name="topic" placeholder="Contoh: Dampak AI terhadap dunia kerja di Indonesia" />
        </div>
        <div>
          <Label htmlFor="materialId">Sumber materi (opsional)</Label>
          <Select id="materialId" name="materialId" defaultValue={defaultMaterialId ?? ""}>
            <option value="">— Tanpa materi, dari topik saja —</option>
            {materials.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="audience">Audiens</Label>
          <Input id="audience" name="audience" placeholder="Dosen & teman sekelas" />
        </div>
        <div>
          <Label htmlFor="count">Jumlah slide</Label>
          <Select id="count" name="count" defaultValue="10">
            {[6, 8, 10, 12, 15].map((n) => <option key={n} value={n}>{n} slide</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="theme">Tema</Label>
          <Select id="theme" name="theme" defaultValue="biru">
            {Object.entries(SLIDE_THEMES).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}
          </Select>
        </div>
        <div className="sm:col-span-2">
          <ErrorText>{error}</ErrorText>
          <Button type="submit" loading={loading} className="mt-2">
            <Sparkles className="size-4" /> {loading ? "Menyusun slide… (±30 detik)" : "Buat presentasi"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
