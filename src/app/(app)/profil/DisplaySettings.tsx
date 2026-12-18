"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { setDisplay, useDisplay, type ReadWidth, type TextSize, type ThemePref } from "@/lib/display";

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{desc}</p>
      </div>
      <div className="shrink-0 sm:w-[340px]">{children}</div>
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: React.ReactNode; title: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl border-2 border-line bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          aria-label={o.title}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-sm font-semibold transition-colors pointer-coarse:min-h-[44px]",
            value === o.value ? "bg-primary-soft text-primary" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative ml-auto flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors", checked ? "bg-primary" : "bg-line")}
    >
      <span className={cn("size-5 rounded-full bg-card shadow transition-transform", checked && "translate-x-5")} />
    </button>
  );
}

const TEXT_SIZES: { value: TextSize; px: number; title: string }[] = [
  { value: "sm", px: 13, title: "Kecil" },
  { value: "md", px: 15, title: "Normal" },
  { value: "lg", px: 17, title: "Besar" },
  { value: "xl", px: 19, title: "Sangat besar" },
];

/** Pengaturan tampilan yang disimpan di perangkat ini (src/lib/display.ts). */
export function DisplaySettings() {
  const d = useDisplay();
  return (
    <div className="mt-1 divide-y divide-line">
      <Row title="Tema" desc="Ikuti tema terang/gelap yang diatur di perangkatmu">
        <Segmented<ThemePref>
          label="Tema"
          value={d.theme}
          onChange={(v) => setDisplay("theme", v)}
          options={[
            { value: "system", label: <><Monitor className="size-4" /> Otomatis</>, title: "Otomatis" },
            { value: "light", label: <><Sun className="size-4" /> Terang</>, title: "Terang" },
            { value: "dark", label: <><Moon className="size-4" /> Gelap</>, title: "Gelap" },
          ]}
        />
      </Row>
      <div className="py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <p className="font-semibold">Ukuran teks bacaan</p>
            <p className="text-sm text-muted">Untuk ringkasan materi dan jawaban AI</p>
          </div>
          <div className="shrink-0 sm:w-[340px]">
            <Segmented<TextSize>
              label="Ukuran teks bacaan"
              value={d.text}
              onChange={(v) => setDisplay("text", v)}
              options={TEXT_SIZES.map((t) => ({ value: t.value, title: t.title, label: <span style={{ fontSize: t.px }}>Aa</span> }))}
            />
          </div>
        </div>
        <p className="mt-3 rounded-2xl bg-raised px-4 py-3 leading-relaxed" style={{ fontSize: "var(--reading-size)", maxWidth: "var(--reading-width)" }}>
          Contoh teks bacaan: pilih ukuran yang bisa kamu baca tanpa menyipitkan mata.
        </p>
      </div>
      <Row title="Lebar baris" desc="±70 huruf per baris, paling nyaman diikuti mata">
        <Segmented<ReadWidth>
          label="Lebar baris"
          value={d.width}
          onChange={(v) => setDisplay("width", v)}
          options={[
            { value: "nyaman", label: "Nyaman", title: "Nyaman" },
            { value: "lebar", label: "Lebar", title: "Lebar" },
          ]}
        />
      </Row>
      <Row title="Kurangi animasi" desc="Matikan gerakan dan transisi">
        <Switch label="Kurangi animasi" checked={d.motion === "reduce"} onChange={(v) => setDisplay("motion", v ? "reduce" : "auto")} />
      </Row>
      <Row title="Efek suara" desc="Bunyi pendek saat menjawab kuis dan menyelesaikan latihan (dan getar di HP)">
        <Switch label="Efek suara" checked={d.sound === "on"} onChange={(v) => setDisplay("sound", v ? "on" : "off")} />
      </Row>
    </div>
  );
}
