"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Type } from "lucide-react";
import { Button, Card, ErrorText, Input, Label, Textarea } from "./ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits";

export type UploadKind = "doc" | "photo" | "text";

const ACCEPT: Record<Exclude<UploadKind, "text">, { accept: string; hint: string }> = {
  doc: { accept: ".pdf,.docx,.pptx,.txt,.md", hint: "PDF, DOCX, PPTX, TXT" },
  photo: { accept: ".png,.jpg,.jpeg,.webp,.avif", hint: "Foto atau scan catatan (JPG, PNG, WEBP)" },
};

/** Form upload materi. Tanpa `kind` tampil dengan pilihan tab (file / teks). */
export function UploadForm({ onDone, kind, bare }: { onDone?: () => void; kind?: UploadKind; bare?: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<"file" | "text">(kind === "text" ? "text" : "file");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const accept = kind && kind !== "text" ? ACCEPT[kind] : { accept: `${ACCEPT.doc.accept},${ACCEPT.photo.accept}`, hint: "PDF, DOCX, PPTX, TXT, foto/scan (JPG, PNG)" };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    if (tab === "file") {
      if (!file) return setError("Pilih file terlebih dahulu");
      if (file.size > MAX_UPLOAD_BYTES) return setError(`Ukuran file maksimal ${MAX_UPLOAD_MB} MB`);
      form.set("file", file);
      form.delete("text");
    }
    setLoading(true);
    try {
      const { id } = await api<{ id: string }>("/api/materials", { method: "POST", body: form });
      onDone?.();
      router.push(`/materi/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const body = (
    <form onSubmit={onSubmit} className="space-y-4">
      {!kind && (
        <div className="flex gap-2">
          {(["file", "text"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn("flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold", tab === t ? "bg-primary text-on-primary" : "border")}
            >
              {t === "file" ? <FileUp className="size-4" /> : <Type className="size-4" />}
              {t === "file" ? "Upload file" : "Tempel teks"}
            </button>
          ))}
        </div>
      )}

      {tab === "file" ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-line p-8 text-center transition",
            drag ? "border-primary bg-primary-soft" : "hover:border-primary/50",
          )}
        >
          <FileUp className="size-8 text-primary" />
          <p className="mt-2 text-sm font-semibold">{file ? file.name : "Klik atau seret file ke sini"}</p>
          <p className="text-xs text-muted">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : `${accept.hint} — maks. ${MAX_UPLOAD_MB} MB`}</p>
          <input ref={inputRef} type="file" hidden accept={accept.accept} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
      ) : (
        <Textarea name="text" rows={8} placeholder="Tempel catatan kuliah, artikel, atau isi materi di sini…" autoFocus={!!kind} />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="title">Judul (opsional)</Label>
          <Input id="title" name="title" placeholder="Contoh: Bab 3 — Termodinamika" />
        </div>
        <div>
          <Label htmlFor="subject">Mata kuliah (opsional)</Label>
          <Input id="subject" name="subject" placeholder="Contoh: Fisika Dasar" />
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" loading={loading} className={cn(bare && "w-full")}>
        {loading ? "Membaca materi…" : "Proses dengan AI"}
      </Button>
    </form>
  );

  return bare ? body : <Card>{body}</Card>;
}
