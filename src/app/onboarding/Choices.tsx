import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Bentuk pilihan jawaban Kenalan (redesign 2026-12-20). Semuanya kartu putih bergaris 2px dengan alas "3D" tipis
 * (`.choice-tile`, sama seperti kartu Jenis ujian); terpilih = garis, alas, dan penanda jadi jingga. Tanpa isian
 * berwarna (garis solid di atas latar redup ditolak pemilik) dan tanpa emoji (peninggalan desain lama).
 */
const TILE = { "--tile-c": "var(--primary)" } as React.CSSProperties;

/** Atribut aksesibilitas: pilihan tunggal = radio, pilihan ganda = tombol tekan. */
const pick = (on: boolean, multi?: boolean) => (multi ? { "aria-pressed": on } : { role: "radio", "aria-checked": on });

/** Penanda di kanan: lingkaran (pilih satu) atau kotak (boleh banyak), jingga bercentang saat terpilih. */
export function Mark({ on, multi }: { on: boolean; multi?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-6 shrink-0 place-items-center border-2 transition-colors",
        multi ? "rounded-lg" : "rounded-full",
        on ? "border-primary bg-primary text-on-primary" : "border-line bg-card",
      )}
    >
      {on && <Check className="size-3.5" strokeWidth={3.5} />}
    </span>
  );
}

/** Baris pilihan (daftar pendek): ikon flat opsional, judul tebal + keterangan, penanda di kanan. */
export function ChoiceRow({
  label, desc, icon, on, multi, onClick,
}: { label: string; desc?: string; icon?: React.ReactNode; on: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...pick(on, multi)}
      data-on={on || undefined}
      style={TILE}
      className="choice-tile flex w-full items-center gap-3.5 rounded-2xl bg-card px-4 py-3 text-left pointer-coarse:min-h-14"
    >
      {icon && <span className="grid size-10 shrink-0 place-items-center">{icon}</span>}
      <span className="min-w-0 flex-1 py-1">
        <span className={cn("block text-[15.5px] font-bold leading-snug transition-colors", on ? "text-primary" : "text-ink")}>{label}</span>
        {desc && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{desc}</span>}
      </span>
      <Mark on={on} multi={multi} />
    </button>
  );
}

/** Pil pilihan (daftar panjang): terpilih = jingga penuh seperti chip mata kuliah, dengan centang bila boleh banyak. */
export function ChoiceChip({ label, on, multi, onClick }: { label: string; on: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...pick(on, multi)}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 py-2 text-left text-[14.5px] font-semibold leading-tight transition active:translate-y-0.5",
        on
          ? "border-primary bg-primary text-on-primary shadow-[0_3px_0_var(--primary-ink)] active:shadow-[0_1px_0_var(--primary-ink)]"
          : "border-line bg-card text-ink shadow-[0_3px_0_var(--line)] hover:border-primary/50 active:shadow-[0_1px_0_var(--line)]",
      )}
    >
      {on && multi && <Check className="-ml-1 size-4 shrink-0" strokeWidth={3} />}
      {label}
    </button>
  );
}

export function Chips({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2.5">
      {children}
    </div>
  );
}

/** Kotak angka (semester): kategori kecil, angka besar, keterangan. */
export function NumberTile({
  kicker, value, desc, on, onClick,
}: { kicker: string; value: string; desc: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} {...pick(on)} data-on={on || undefined} style={TILE} className="choice-tile relative rounded-2xl bg-card p-4 text-left">
      <span className="absolute right-3.5 top-3.5">
        <Mark on={on} />
      </span>
      <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-muted">{kicker}</span>
      <span className={cn("tabular mt-1.5 block font-display text-[30px] font-bold leading-none transition-colors", on ? "text-primary" : "text-ink")}>{value}</span>
      <span className="mt-2 block text-[13px] leading-snug text-muted">{desc}</span>
    </button>
  );
}

/** Kartu gaya bahasa: contoh kalimat Maha di gelembung, lalu nama gaya + penanda. */
export function ToneCard({ label, sample, on, onClick }: { label: string; sample: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} {...pick(on)} data-on={on || undefined} style={TILE} className="choice-tile flex flex-col rounded-2xl bg-card p-4 text-left">
      <span className="block rounded-[18px] rounded-tl-[6px] bg-raised px-3.5 py-2.5 text-[15px] leading-snug text-ink">{sample}</span>
      <span className="mt-3.5 flex items-center justify-between gap-3">
        <span className={cn("text-[15.5px] font-bold transition-colors", on ? "text-primary" : "text-ink")}>{label}</span>
        <Mark on={on} />
      </span>
    </button>
  );
}

/* ---------- Kontrol interaktif (redesign v3, 2026-12-20) ---------- */

type Daily = { minutes: number; label: string; xp: number };
const DIAL = { c: 130, r: 96 };
const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: DIAL.c + r * Math.sin(a), y: DIAL.c - r * Math.cos(a) };
};

/**
 * Jam putar target harian (pemilik: "lebih interaktif, kaya slider putar jam"): busur jingga dari jam 12 sejauh menit
 * yang dipilih (60 menit = satu putaran), pegangan bisa diseret atau diketuk di mana saja pada jam, berhenti di 10 / 20 /
 * 30 / 60. Panah keyboard menggeser pilihan (role slider).
 */
export function DailyDial({ value, options, onChange }: { value: number; options: readonly Daily[]; onChange: (m: number) => void }) {
  const index = Math.max(0, options.findIndex((o) => o.minutes === value));
  const current = options.find((o) => o.minutes === value);
  const deg = current ? (current.minutes / 60) * 360 : 0;
  const end = polar(Math.min(deg, 359.99), DIAL.r);
  const start = polar(0, DIAL.r);

  const fromPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 280 - 10 - DIAL.c;
    const y = ((e.clientY - box.top) / box.height) * 280 - 10 - DIAL.c;
    const m = (((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360) / 6;
    // jarak melingkar: 60 menit = posisi jam 12 juga
    const dist = (o: number) => (o === 60 ? Math.min(Math.abs(m - 60), m) : Math.abs(m - o));
    const best = options.reduce((b, o) => (dist(o.minutes) < dist(b.minutes) ? o : b), options[0]);
    if (best.minutes !== value) onChange(best.minutes);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[280px]">
        <svg
          viewBox="-10 -10 280 280"
          role="slider"
          tabIndex={0}
          aria-label="Lama belajar per hari"
          aria-valuemin={options[0].minutes}
          aria-valuemax={options[options.length - 1].minutes}
          aria-valuenow={current?.minutes}
          aria-valuetext={current ? `${current.minutes} menit, ${current.label}` : "Belum dipilih"}
          className="block w-full cursor-pointer touch-none select-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
          }}
          onPointerMove={(e) => e.buttons && fromPointer(e)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const next = options[Math.min(options.length - 1, Math.max(0, (current ? index : -1) + step))];
            onChange(next.minutes);
          }}
        >
          <circle cx={DIAL.c} cy={DIAL.c} r={DIAL.r + 22} fill="var(--card)" stroke="var(--line)" strokeWidth="2" />
          <circle cx={DIAL.c} cy={DIAL.c} r={DIAL.r} fill="none" stroke="var(--raised)" strokeWidth="22" />
          {Array.from({ length: 12 }, (_, n) => {
            const p = polar(n * 30, DIAL.r - 30);
            return <circle key={n} cx={p.x} cy={p.y} r={n % 3 === 0 ? 3.2 : 2} fill="var(--line)" />;
          })}
          {current &&
            (deg >= 360 ? (
              <circle cx={DIAL.c} cy={DIAL.c} r={DIAL.r} fill="none" stroke="var(--flat-orange)" strokeWidth="22" />
            ) : (
              <path
                d={`M${start.x} ${start.y}A${DIAL.r} ${DIAL.r} 0 ${deg > 180 ? 1 : 0} 1 ${end.x} ${end.y}`}
                fill="none"
                stroke="var(--flat-orange)"
                strokeWidth="22"
                strokeLinecap="round"
                className="transition-[d] duration-300"
              />
            ))}
          {/* titik berhenti (10, 20, 30, 60): angka kecil di dalam lintasan */}
          {options.map((o) => {
            const p = polar((o.minutes / 60) * 360 === 360 ? 0 : (o.minutes / 60) * 360, DIAL.r);
            const on = o.minutes === value;
            return (
              <text key={o.minutes} x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={on || (current && o.minutes < current.minutes) ? "#fff" : "var(--muted)"}>
                {o.minutes}
              </text>
            );
          })}
          {current && (
            <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: `${DIAL.c}px ${DIAL.c}px`, transition: "transform 0.3s var(--ease-out)" }}>
              <circle cx={DIAL.c} cy={DIAL.c - DIAL.r} r="17" fill="#fff" stroke="var(--flat-orange-deep)" strokeWidth="4" />
            </g>
          )}
        </svg>
        <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular font-landing text-[52px] font-extrabold leading-none text-ink">{current ? current.minutes : "?"}</span>
          <span className="mt-1 text-[13px] font-semibold text-muted">menit sehari</span>
        </div>
      </div>
      <p className="mt-4 text-center text-[15px] text-muted">
        {current ? (
          <>
            <span className="font-bold text-ink">{current.label}</span> · target {current.xp} XP sehari
          </>
        ) : (
          "Putar atau ketuk jamnya."
        )}
      </p>
    </div>
  );
}

type Slot = { key: "pagi" | "siang" | "sore" | "malam" | "larut"; label: string; desc: string };

/**
 * Slider waktu belajar: rel dengan lima titik (pagi → larut malam), kenop berikon yang bisa diseret atau diketuk; poster di
 * atasnya ikut berubah jadi langit waktu itu (lihat `SKY` di Onboarding.tsx). Panah keyboard menggeser (role slider).
 */
export function TimeSlider({ value, options, icon, onChange }: { value: string; options: readonly Slot[]; icon: (k: Slot["key"]) => React.ReactNode; onChange: (k: string) => void }) {
  const index = options.findIndex((o) => o.key === value);
  const current = options[index];
  const pct = (i: number) => (i / (options.length - 1)) * 100;
  const fromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round(Math.min(1, Math.max(0, (e.clientX - box.left - 28) / (box.width - 56))) * (options.length - 1));
    if (options[i].key !== value) onChange(options[i].key);
  };
  return (
    <div>
      <p className="text-center">
        <span className="block font-landing text-[30px] font-extrabold uppercase leading-none text-ink">{current ? current.label : "Geser ke waktumu"}</span>
        <span className="mt-1.5 block text-[15px] text-muted">{current ? current.desc.replace(" – ", "–") : "Pagi sampai larut malam"}</span>
      </p>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Waktu belajar"
        aria-valuemin={0}
        aria-valuemax={options.length - 1}
        aria-valuenow={index < 0 ? undefined : index}
        aria-valuetext={current ? `${current.label}, ${current.desc}` : "Belum dipilih"}
        className="relative mt-7 h-16 cursor-pointer touch-none select-none rounded-2xl px-7 outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => e.buttons && fromPointer(e)}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          onChange(options[Math.min(options.length - 1, Math.max(0, (index < 0 ? -1 : index) + step))].key);
        }}
      >
        <div className="absolute inset-x-7 top-1/2 h-3 -translate-y-1/2 rounded-full bg-raised" />
        {options.map((o, i) => (
          <span key={o.key} className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-line" style={{ left: `calc(28px + (100% - 56px) * ${pct(i) / 100})` }} />
        ))}
        {current && (
          <span
            className="absolute top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-primary bg-card shadow-[0_3px_0_var(--primary)] transition-[left] duration-300 ease-out"
            style={{ left: `calc(28px + (100% - 56px) * ${pct(index) / 100})` }}
          >
            {icon(current.key)}
          </span>
        )}
      </div>
      <div className="mt-1 flex justify-between px-1">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={() => onChange(o.key)} className={cn("w-14 text-center text-[12.5px] font-semibold transition-colors pointer-coarse:min-h-[44px]", o.key === value ? "text-primary" : "text-muted hover:text-ink")}>
            {o.label === "Larut malam" ? "Larut" : o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
