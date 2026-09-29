"use client";

import { useEffect, useRef, useState } from "react";
import { cn, formatNumber } from "@/lib/utils";

export type Point = { label: string; value: number };

/** Batas atas sumbu yang "bulat" (1, 2, 5 × 10ⁿ) supaya angka sumbu mudah dibaca. */
function niceMax(n: number) {
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * p >= n) ?? 10;
  return step * p;
}

const fmt = (n: number) => formatNumber(Math.round(n * 10) / 10);

/** Lebar elemen (px), mengikuti perubahan ukuran layar. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Tabel data di bawah grafik ("Lihat data"), supaya nilai tidak hanya bisa dibaca lewat hover. */
function DataTable({ rows, head }: { rows: React.ReactNode[][]; head: string[] }) {
  return (
    <div className="mt-2 max-h-56 overflow-y-auto rounded-2xl border-2 border-line">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-card text-muted">
          <tr className="border-b border-line">
            {head.map((h, i) => (
              <th key={h} className={cn("px-3 py-1.5 font-semibold", i > 0 && "text-right")}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {r.map((c, j) => (
                <td key={j} className={cn("px-3 py-1.5", j > 0 && "text-right tabular-nums")}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LineKey({ muted }: { muted?: boolean }) {
  return <span aria-hidden className={cn("inline-block h-0.5 w-3.5 shrink-0 rounded-full", muted ? "bg-muted/50" : "bg-primary")} />;
}

/**
 * Grafik tren harian (garis + arsiran tipis). `compare` = nilai periode sebelumnya yang sama panjang, digambar abu
 * di belakang supaya naik/turunnya terlihat. Garis bantu vertikal mengikuti pointer (atau ←/→ saat difokus) dan
 * tooltip menampilkan semua seri di tanggal itu.
 */
export function TrendChart({ data, compare, unit, height = 170 }: { data: Point[]; compare?: number[]; unit: string; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const n = data.length;
  const max = niceMax(Math.max(0, ...data.map((d) => d.value), ...(compare ?? [])));
  const top = 6;
  const x = (i: number) => (n <= 1 ? w / 2 : (i / (n - 1)) * w);
  const y = (v: number) => top + (1 - v / max) * (height - top);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const line = path(data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const prevTotal = compare?.reduce((s, v) => s + v, 0);
  const every = Math.max(1, Math.ceil(n / 5));
  const ticks = data.map((_, i) => i).filter((i) => i % every === 0 && n - 1 - i >= every / 2).concat(n - 1);

  function pick(clientX: number, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    setHover(Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1)))));
  }
  function onKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setHover((h) => Math.max(0, Math.min(n - 1, (h ?? n - 1) + (e.key === "ArrowLeft" ? -1 : 1))));
  }

  const active = hover === null ? null : data[hover];
  const last = data.at(-1);
  // Tooltip dijaga tetap di dalam area grafik
  const tipLeft = hover === null ? 0 : Math.max(70, Math.min(w - 70, x(hover)));

  return (
    <div>
      <div className="flex">
        <div className="flex w-10 shrink-0 flex-col justify-between pr-2 text-right text-[10px] leading-none tabular-nums text-muted" style={{ height, paddingTop: top - 4 }} aria-hidden>
          <span>{formatNumber(max)}</span>
          <span>{fmt(max / 2)}</span>
          <span className="translate-y-1">0</span>
        </div>
        <div
          ref={ref}
          role="group"
          aria-roledescription="grafik"
          tabIndex={0}
          aria-label={`Grafik ${unit} per hari. Total ${formatNumber(total)}${last ? `, hari terakhir ${formatNumber(last.value)}` : ""}. Tekan panah kiri/kanan untuk membaca per hari.`}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
          className="relative min-w-0 flex-1 touch-pan-y rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          style={{ height }}
        >
          {w > 0 && (
            <svg width={w} height={height} className="absolute inset-0 overflow-visible" aria-hidden>
              {[0, 0.5, 1].map((f) => (
                <line key={f} x1={0} x2={w} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" strokeWidth={1} shapeRendering="crispEdges" />
              ))}
              {compare && compare.length === n && (
                <path d={path(compare)} fill="none" stroke="var(--muted)" strokeOpacity={0.45} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
              )}
              <path d={`${line}L${x(n - 1)},${height}L${x(0)},${height}Z`} fill="var(--primary)" fillOpacity={0.1} />
              <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {hover !== null && (
                <>
                  <line x1={x(hover)} x2={x(hover)} y1={0} y2={height} stroke="var(--muted)" strokeOpacity={0.5} strokeWidth={1} />
                  {compare && compare.length === n && <circle cx={x(hover)} cy={y(compare[hover])} r={3.5} fill="var(--muted)" stroke="var(--card)" strokeWidth={2} />}
                  <circle cx={x(hover)} cy={y(data[hover].value)} r={4.5} fill="var(--primary)" stroke="var(--card)" strokeWidth={2} />
                </>
              )}
              {hover === null && last && <circle cx={x(n - 1)} cy={y(last.value)} r={4} fill="var(--primary)" stroke="var(--card)" strokeWidth={2} />}
            </svg>
          )}
          {active && hover !== null && (
            <div
              role="status"
              className="pointer-events-none absolute top-0 z-10 min-w-[120px] -translate-x-1/2 -translate-y-[calc(100%+6px)] whitespace-nowrap rounded-xl border-2 border-line bg-card px-2.5 py-1.5 text-xs shadow-sm"
              style={{ left: tipLeft }}
            >
              <span className="block text-muted">{active.label}</span>
              <span className="flex items-center gap-1.5">
                {compare && <LineKey />}
                <b className="text-sm">{formatNumber(active.value)}</b> <span className="text-muted">{unit}</span>
              </span>
              {compare && compare.length === n && (
                <span className="flex items-center gap-1.5 text-muted">
                  <LineKey muted /> {formatNumber(compare[hover])} periode lalu
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      {/* Sumbu X: beberapa tanggal saja supaya tidak bertumpuk */}
      <div className="relative ml-10 mt-1.5 h-3.5 text-[10px] text-muted" aria-hidden>
        {w > 0 &&
          ticks.map((i) => (
            <span
              key={i}
              className="absolute whitespace-nowrap"
              style={{ left: x(i), transform: i === 0 ? "none" : i === n - 1 ? "translateX(-100%)" : "translateX(-50%)" }}
            >
              {data[i].label}
            </span>
          ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1.5">
            {compare && <LineKey />}
            {compare ? "Periode ini" : "Total"} <b className="text-ink tabular-nums">{formatNumber(total)}</b>
          </span>
          {compare && prevTotal !== undefined && (
            <span className="flex items-center gap-1.5">
              <LineKey muted /> Periode sebelumnya <b className="text-ink tabular-nums">{formatNumber(prevTotal)}</b>
            </span>
          )}
        </span>
        <button type="button" onClick={() => setTable(!table)} className="font-semibold text-primary hover:underline" aria-expanded={table}>
          {table ? "Sembunyikan data" : "Lihat data"}
        </button>
      </div>
      {table && (
        <DataTable
          head={compare ? ["Tanggal", unit, "Periode lalu"] : ["Tanggal", unit]}
          rows={data.map((d, i) => (compare ? [d.label, formatNumber(d.value), formatNumber(compare[i] ?? 0)] : [d.label, formatNumber(d.value)])).reverse()}
        />
      )}
    </div>
  );
}

/**
 * Grafik kolom satu seri (mis. per jam). Tiap kolom = target hover & fokus keyboard dengan tooltip nilainya;
 * "Lihat data" membuka tabelnya.
 */
export function ColumnChart({ data, unit, height = 150, labelEvery }: { data: Point[]; unit: string; height?: number; labelEvery?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const every = labelEvery ?? Math.max(1, Math.ceil(data.length / 6));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const active = hover === null ? null : data[hover];

  return (
    <div>
      <div className="flex" style={{ height }}>
        <div className="flex w-10 shrink-0 flex-col justify-between pb-px pr-2 text-right text-[10px] leading-none tabular-nums text-muted" aria-hidden>
          <span>{formatNumber(max)}</span>
          <span>{fmt(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1" onPointerLeave={() => setHover(null)}>
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden>
            <span className="border-t border-line" />
            <span className="border-t border-line" />
            <span className="border-t border-line" />
          </div>
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <button
                key={d.label + i}
                type="button"
                aria-label={`${d.label}: ${formatNumber(d.value)} ${unit}`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="flex h-full min-w-0 flex-1 items-end justify-center rounded-t-[4px] outline-none focus-visible:bg-raised/70"
              >
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-primary transition-opacity"
                  style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 2 : 0, opacity: hover === null || hover === i ? 1 : 0.4 }}
                />
              </button>
            ))}
          </div>
          {active && hover !== null && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-line bg-card px-2.5 py-1.5 text-xs shadow-sm"
              style={{
                left: `${Math.max(12, Math.min(88, ((hover + 0.5) / data.length) * 100))}%`,
                bottom: `calc(${Math.min(100, (active.value / max) * 100)}% + 6px)`,
              }}
            >
              <b className="text-sm">{fmt(active.value)}</b> <span className="text-muted">{unit}</span>
              <span className="block text-muted">{active.label}</span>
            </div>
          )}
        </div>
      </div>
      <div className="ml-10 mt-1.5 flex gap-[2px] text-[10px] text-muted" aria-hidden>
        {data.map((d, i) => (
          <span key={d.label + i} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">
            {i % every === 0 ? d.label : ""}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
        <span>
          Total <b className="text-ink tabular-nums">{fmt(total)}</b> {unit}
        </span>
        <button type="button" onClick={() => setTable(!table)} className="font-semibold text-primary hover:underline" aria-expanded={table}>
          {table ? "Sembunyikan data" : "Lihat data"}
        </button>
      </div>
      {table && <DataTable head={["", unit]} rows={data.map((d) => [d.label, fmt(d.value)])} />}
    </div>
  );
}

/**
 * Peta panas hari × jam (satu warna oranye, makin pekat makin ramai). Tiap sel punya tooltip saat hover/fokus;
 * "Lihat data" = ringkasan per hari (total & jam tersibuk).
 */
export function Heatmap({ rows, cols, values, unit, colEvery = 3 }: { rows: string[]; cols: string[]; values: number[][]; unit: string; colEvery?: number }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...values.flat());
  const cell = hover ? values[hover[0]][hover[1]] : 0;
  const shade = (v: number) => (v ? `color-mix(in oklab, var(--primary-solid) ${Math.round(12 + (v / max) * 88)}%, var(--card))` : "var(--raised)");

  return (
    <div>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="relative min-w-[480px]" onPointerLeave={() => setHover(null)}>
          <div className="mb-1 ml-10 grid gap-[2px] text-[10px] text-muted" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }} aria-hidden>
            {cols.map((c, i) => (
              <span key={c} className="whitespace-nowrap">{i % colEvery === 0 ? c : ""}</span>
            ))}
          </div>
          {rows.map((r, ri) => (
            <div key={r} className="mb-[2px] flex items-center">
              <span className="w-10 shrink-0 pr-2 text-right text-[11px] text-muted">{r}</span>
              <div className="grid flex-1 gap-[2px]" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }}>
                {cols.map((c, ci) => {
                  const v = values[ri][ci];
                  const on = hover?.[0] === ri && hover?.[1] === ci;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={`${r} ${c}: ${formatNumber(v)} ${unit}`}
                      onPointerEnter={() => setHover([ri, ci])}
                      onFocus={() => setHover([ri, ci])}
                      onBlur={() => setHover(null)}
                      className={cn("h-6 rounded-[4px] outline-none transition-shadow", on && "ring-2 ring-ink/70")}
                      style={{ background: shade(v) }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
          {hover && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl border-2 border-line bg-card px-2.5 py-1.5 text-xs shadow-sm"
              style={{ left: `calc(40px + (100% - 40px) * ${(Math.max(2, Math.min(cols.length - 3, hover[1])) + 0.5) / cols.length})`, top: 16 + hover[0] * 26 - 4 }}
            >
              <b className="text-sm">{formatNumber(cell)}</b> <span className="text-muted">{unit}</span>
              <span className="block text-muted">
                {rows[hover[0]]}, {cols[hover[1]]}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5" aria-hidden>
          Sepi
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <span key={f} className="size-3 rounded-[3px]" style={{ background: shade(f ? f * max : 0) }} />
          ))}
          Ramai
        </span>
        <button type="button" onClick={() => setTable(!table)} className="font-semibold text-primary hover:underline" aria-expanded={table}>
          {table ? "Sembunyikan data" : "Lihat data"}
        </button>
      </div>
      {table && (
        <DataTable
          head={["Hari", `Total ${unit}`, "Jam tersibuk"]}
          rows={rows.map((r, ri) => {
            const row = values[ri];
            const peak = row.indexOf(Math.max(...row));
            return [r, formatNumber(row.reduce((a, b) => a + b, 0)), row[peak] ? `${cols[peak]} (${formatNumber(row[peak])})` : "–"];
          })}
        />
      )}
    </div>
  );
}
