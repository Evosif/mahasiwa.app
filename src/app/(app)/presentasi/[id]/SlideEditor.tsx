"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Download, Plus, Save, Trash2 } from "lucide-react";
import { Button, Card, ErrorText, Input, Label, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { SLIDE_THEMES, type ThemeKey } from "@/lib/themes";
import { cn } from "@/lib/utils";

type Slide = { title: string; bullets: string[]; notes: string };
type Deck = { title: string; theme: ThemeKey; slides: Slide[] };

export function SlideEditor({ id, initial }: { id: string; initial: Deck }) {
  const router = useRouter();
  const [deck, setDeck] = useState(initial);
  const [sel, setSel] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const t = SLIDE_THEMES[deck.theme];
  const slide = deck.slides[sel];

  function update(fn: (d: Deck) => Deck) {
    setDeck(fn);
    setDirty(true);
  }
  function updateSlide(patch: Partial<Slide>) {
    update((d) => ({ ...d, slides: d.slides.map((s, i) => (i === sel ? { ...s, ...patch } : s)) }));
  }
  function move(dir: -1 | 1) {
    const j = sel + dir;
    if (j < 0 || j >= deck.slides.length) return;
    update((d) => {
      const slides = [...d.slides];
      [slides[sel], slides[j]] = [slides[j], slides[sel]];
      return { ...d, slides };
    });
    setSel(j);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api(`/api/presentations/${id}`, { method: "PUT", json: deck });
      setDirty(false);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function download() {
    if (dirty && !(await save())) return;
    const a = document.createElement("a");
    a.href = `/api/presentations/${id}/pptx`;
    a.click();
  }

  async function remove() {
    if (!confirm("Hapus presentasi ini?")) return;
    await api(`/api/presentations/${id}`, { method: "DELETE" });
    router.push("/presentasi");
    router.refresh();
  }

  const isCover = sel === 0;

  return (
    <>
      <Link href="/presentasi" className="mb-3 inline-block text-sm font-semibold text-primary">← Semua presentasi</Link>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Input
          value={deck.title}
          onChange={(e) => update((d) => ({ ...d, title: e.target.value }))}
          className="max-w-md text-lg font-bold"
        />
        <Select value={deck.theme} onChange={(e) => update((d) => ({ ...d, theme: e.target.value as ThemeKey }))} className="w-44">
          {Object.entries(SLIDE_THEMES).map(([k, th]) => <option key={k} value={k}>{th.name}</option>)}
        </Select>
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={save} loading={saving} disabled={!dirty}>
            <Save className="size-4" /> {dirty ? "Simpan" : "Tersimpan"}
          </Button>
          <Button onClick={download}>
            <Download className="size-4" /> Unduh .pptx
          </Button>
          <Button variant="ghost" onClick={remove} aria-label="Hapus presentasi">
            <Trash2 className="size-4 text-danger" />
          </Button>
        </div>
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-4 lg:grid-cols-[180px_1fr]">
        {/* Daftar thumbnail */}
        <div className="flex gap-2 overflow-x-auto lg:max-h-[75vh] lg:flex-col lg:overflow-y-auto">
          {deck.slides.map((s, i) => (
            <button
              key={i}
              onClick={() => setSel(i)}
              className={cn(
                "aspect-video w-36 shrink-0 rounded-lg border-2 p-2 text-left text-[9px] font-bold leading-tight lg:w-full",
                i === sel ? "border-primary" : "border-transparent",
              )}
              style={{ background: `#${i === 0 ? t.coverBg : t.bg}`, color: `#${i === 0 ? t.coverText : t.title}` }}
            >
              <span className="opacity-60">{i + 1}. </span>
              {s.title}
            </button>
          ))}
          <Button
            variant="secondary"
            className="shrink-0"
            onClick={() => {
              update((d) => ({ ...d, slides: [...d.slides, { title: "Slide baru", bullets: ["Poin pertama"], notes: "" }] }));
              setSel(deck.slides.length);
            }}
          >
            <Plus className="size-4" /> Slide
          </Button>
        </div>

        <div className="min-w-0 space-y-4">
          {/* Preview */}
          <div
            className="relative aspect-video w-full overflow-hidden rounded-xl border shadow-sm"
            style={{ background: `#${isCover ? t.coverBg : t.bg}` }}
          >
            {isCover ? (
              <div className="flex h-full flex-col justify-center px-[6%]">
                <p className="text-[clamp(18px,3.5vw,40px)] font-extrabold leading-tight" style={{ color: `#${t.coverText}` }}>
                  {slide.title}
                </p>
                <div className="my-3 h-1 w-16" style={{ background: `#${t.accent}` }} />
                <p className="text-[clamp(11px,1.6vw,18px)]" style={{ color: `#${t.coverText}` }}>{slide.bullets.join(" • ")}</p>
              </div>
            ) : (
              <div className="h-full px-[6%] py-[4%]">
                <div className="absolute inset-y-0 left-0 w-2" style={{ background: `#${t.accent}` }} />
                <p className="text-[clamp(14px,2.6vw,30px)] font-bold" style={{ color: `#${t.title}` }}>{slide.title}</p>
                <ul className="mt-[3%] list-disc space-y-[1.2%] pl-6 text-[clamp(10px,1.7vw,20px)]" style={{ color: `#${t.text}` }}>
                  {slide.bullets.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
                <span className="absolute bottom-2 right-4 text-xs" style={{ color: `#${t.accent}` }}>{sel + 1}</span>
              </div>
            )}
          </div>

          {/* Editor */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Edit slide {sel + 1}</p>
              <div className="flex gap-1">
                <Button variant="ghost" onClick={() => move(-1)} disabled={sel === 0} aria-label="Naikkan"><ArrowUp className="size-4" /></Button>
                <Button variant="ghost" onClick={() => move(1)} disabled={sel === deck.slides.length - 1} aria-label="Turunkan"><ArrowDown className="size-4" /></Button>
                <Button
                  variant="ghost"
                  disabled={deck.slides.length <= 1}
                  onClick={() => {
                    update((d) => ({ ...d, slides: d.slides.filter((_, i) => i !== sel) }));
                    setSel((s) => Math.max(0, s - 1));
                  }}
                  aria-label="Hapus slide"
                >
                  <Trash2 className="size-4 text-danger" />
                </Button>
              </div>
            </div>
            <div>
              <Label>Judul</Label>
              <Input value={slide.title} onChange={(e) => updateSlide({ title: e.target.value })} />
            </div>
            <div>
              <Label>Poin-poin (satu per baris)</Label>
              <Textarea
                rows={5}
                value={slide.bullets.join("\n")}
                onChange={(e) => updateSlide({ bullets: e.target.value.split("\n") })}
                onBlur={() => updateSlide({ bullets: slide.bullets.map((b) => b.trim()).filter(Boolean) })}
              />
            </div>
            <div>
              <Label>Catatan pembicara</Label>
              <Textarea rows={3} value={slide.notes} onChange={(e) => updateSlide({ notes: e.target.value })} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
