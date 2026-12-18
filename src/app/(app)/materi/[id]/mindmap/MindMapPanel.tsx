"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, ListTree, Loader2, RotateCcw, TriangleAlert } from "lucide-react";
import { MindMapView } from "@/components/MindMapView";
import { Modal } from "@/components/Modal";
import { BackToMaterial } from "../SectionHeader";
import { Markdown } from "@/components/Markdown";
import { BabIcon, MindMapIcon } from "@/components/NoteIcons";
import { overviewTree, treeSignature, type MindNode } from "@/lib/mindmap";
import { BRANCH_TONES, countDescendants } from "@/lib/mindmap-layout";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

export type ChapterMap = { title: string; outline: MindNode; tree: MindNode | null; stale: boolean };
/** new = buat bila belum ada, force = buat ulang, prefetch = siapkan bab berikutnya di latar. */
type Job = "new" | "force" | "prefetch";
export type Mode = "peta" | "daftar";
const MODES: { key: Mode; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { key: "peta", label: "Peta", icon: MindMapIcon },
  { key: "daftar", label: "Daftar", icon: ListTree },
];

function omit<T>(obj: Record<number, T>, key: number) {
  const next = { ...obj };
  delete next[key];
  return next;
}

/** Peta mengisi sisa layar di bawah kepala halaman (HP, tablet, dan desktop), jadi halaman tidak perlu digulir. */
const MAP_FILL = "h-full min-h-[240px]";
const round =
  "grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-line bg-card text-ink transition-colors hover:border-primary/50 disabled:opacity-40 [&_svg]:size-5";

const chip =
  "inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-primary/60 hover:text-primary pointer-coarse:h-11 [&_svg]:size-4";

/**
 * Halaman Mind Map materi (meniru pelajarin.ai, plus): tab Ringkasan (semua bab dalam satu peta, langsung tampil
 * tanpa AI) dan satu tab per bab (peta AI dari catatan bab, dibuat saat tab dibuka & disimpan; bab berikutnya
 * disiapkan di latar). Tampilan Peta atau Daftar (lebih enak dibaca di HP).
 */
export function MindMapPanel({
  id, material, intro, chapters, initial, initialMode = "peta",
}: { id: string; material: string; intro: string; chapters: ChapterMap[]; initial: number; initialMode?: Mode }) {
  const [tab, setTab] = useState(initial);
  const [maps, setMaps] = useState<Record<number, MindNode>>(() => Object.fromEntries(chapters.flatMap((c, i) => (c.tree ? [[i, c.tree]] : []))));
  const [stale, setStale] = useState(() => new Set(chapters.flatMap((c, i) => (c.stale ? [i] : []))));
  const [jobs, setJobs] = useState<Record<number, Job>>(() => (initial >= 0 && !chapters[initial].tree ? { [initial]: "new" } : {}));
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [rev, setRev] = useState<Record<number, number>>({});
  const [mode, setMode] = useState<Mode>(initialMode);
  const [picking, setPicking] = useState(false);
  const running = useRef(new Set<number>());
  const known = useRef(new Set(chapters.flatMap((c, i) => (c.tree ? [i] : []))));
  const current = useRef(initial);

  // Jalankan permintaan peta yang antre (satu per bab; aman walau efek dijalankan dua kali)
  useEffect(() => {
    for (const [key, job] of Object.entries(jobs)) {
      const i = Number(key);
      if (running.current.has(i)) continue;
      running.current.add(i);
      api<{ tree: MindNode }>(`/api/materials/${id}/mindmap`, { json: { chapter: i, force: job === "force" } })
        .then(({ tree }) => {
          known.current.add(i);
          setMaps((m) => ({ ...m, [i]: tree }));
          setRev((r) => ({ ...r, [i]: (r[i] ?? 0) + 1 }));
          setStale((s) => new Set([...s].filter((x) => x !== i)));
          setErrors((e) => omit(e, i));
          // Siapkan bab berikutnya supaya saat tabnya dibuka peta sudah jadi
          const next = i + 1;
          if (job !== "prefetch" && next < chapters.length && !known.current.has(next)) setJobs((j) => (j[next] ? j : { ...j, [next]: "prefetch" }));
        })
        .catch((err: Error) => {
          // Gagal menyiapkan di latar tidak perlu diumumkan, kecuali pengguna sedang menunggu bab itu
          if (job !== "prefetch" || current.current === i) setErrors((e) => ({ ...e, [i]: err.message }));
        })
        .finally(() => {
          running.current.delete(i);
          setJobs((j) => omit(j, i));
        });
    }
  }, [jobs, id, chapters.length]);

  // Tab dari tautan (?bab=n) digeser supaya terlihat
  useEffect(() => {
    document.getElementById(`mm-tab-${initial}`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [initial]);

  function open(i: number) {
    current.current = i;
    setTab(i);
    if (i >= 0 && !maps[i] && !errors[i]) setJobs((j) => (j[i] && j[i] !== "prefetch" ? j : { ...j, [i]: "new" }));
    window.history.replaceState(null, "", i >= 0 ? `?bab=${i + 1}` : window.location.pathname);
    document.getElementById(`mm-tab-${i}`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }

  function retry(i: number, force = false) {
    setErrors((e) => omit(e, i));
    setJobs((j) => ({ ...j, [i]: force ? "force" : "new" }));
  }

  const overview = useMemo(
    () => overviewTree(material, intro, chapters.map((c, i) => ({ title: c.title, tree: maps[i] ?? c.outline }))),
    [material, intro, chapters, maps],
  );
  const chapter = tab >= 0 ? chapters[tab] : null;
  const error = tab >= 0 ? errors[tab] : undefined;
  // Bab tanpa peta AI karena gagal: tampilkan peta dari subjudul catatannya
  const tree = tab < 0 ? overview : (maps[tab] ?? (error ? chapter!.outline : null));
  const busy = tab >= 0 && !!jobs[tab] && jobs[tab] !== "prefetch";
  const generating = tab >= 0 && !maps[tab] && !error;
  const name = tab < 0 ? material : `${tab + 1}. ${chapter!.title}`;

  const actions = (node: MindNode, path: MindNode[]) => {
    const ch = tab >= 0 ? tab : path[1]?.chapter;
    if (ch === undefined) return null;
    return (
      <>
        {tab < 0 && node.chapter !== undefined && (
          <button type="button" onClick={() => open(ch)} className={chip}>
            <MindMapIcon strokeWidth={1.8} /> Buka mind map bab
          </button>
        )}
        <Link href={`/materi/${id}/bab/${ch + 1}`} className={chip}>
          <BabIcon strokeWidth={1.8} /> Baca bab {ch + 1}
        </Link>
      </>
    );
  };

  const last = chapters.length - 1;
  const status = (i: number) =>
    jobs[i] ? (
      <Loader2 className="size-4 shrink-0 animate-spin text-muted" aria-label="Sedang dibuat" />
    ) : stale.has(i) ? (
      <span className="size-2 shrink-0 rounded-full bg-sun" aria-label="Catatan sudah berubah" />
    ) : maps[i] ? (
      <CircleCheck className="size-4 shrink-0 text-success" aria-label="Mind map siap" />
    ) : null;
  const regen = tab >= 0 && !!maps[tab] && !error;

  return (
    // HP & tablet: layar penuh ala aplikasi (seperti Chat) supaya peta tidak berebut gulir dengan halaman.
    // Desktop: setinggi layar dikurangi padding atas/bawah konten (pt-8 + pb-10); tampilan Daftar tetap digulir biasa.
    <div
      className={cn(
        "mm-page max-lg:fixed max-lg:inset-0 max-lg:z-20 max-lg:flex max-lg:h-dvh max-lg:flex-col max-lg:bg-paper",
        mode !== "daftar" && "lg:flex lg:h-[calc(100dvh-136px)] lg:min-h-[520px] lg:flex-col",
      )}
    >
      <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-3 sm:flex-nowrap sm:pl-[68px] lg:hidden">
        {/* HP: baris judul, dengan ruang untuk tombol menu aplikasi di kiri */}
        <div className="flex w-full min-w-0 items-center gap-2 pl-14 sm:hidden">
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold">Mind Map</h1>
          <Link href={`/materi/${id}`} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-muted">
            <ArrowLeft className="size-4" /> Materi
          </Link>
        </div>
        <div className="flex min-w-0 flex-1 basis-full items-center gap-2 sm:basis-auto">
          <button type="button" onClick={() => open(tab - 1)} disabled={tab < 0} aria-label="Sebelumnya" className={round}>
            <ChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => setPicking(true)}
            aria-haspopup="dialog"
            className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl border-2 border-line bg-card pl-2 pr-3 text-left transition-colors hover:border-primary/50"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-xs font-bold text-on-primary">
              {tab < 0 ? <MindMapIcon className="size-4" strokeWidth={1.8} /> : tab + 1}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold">{tab < 0 ? "Ringkasan semua bab" : chapter!.title}</span>
              <span className="block truncate text-[11.5px] text-muted">
                {tab < 0 ? `${chapters.length} bab` : `Bab ${tab + 1} dari ${chapters.length}${tree && !generating ? ` · ${countDescendants(tree)} konsep` : ""}`}
              </span>
            </span>
            {tab >= 0 && status(tab)}
            <ChevronDown className="size-4 shrink-0 text-muted" />
          </button>
          <button type="button" onClick={() => open(tab + 1)} disabled={tab >= last} aria-label="Berikutnya" className={round}>
            <ChevronRight />
          </button>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <ModeSwitch mode={mode} onChange={setMode} className="flex-1 sm:flex-none" />
          {regen && (
            <button type="button" onClick={() => retry(tab, true)} disabled={busy} aria-label="Buat ulang mind map bab ini" title="Buat ulang" className={cn(round, "size-11 rounded-full")}>
              {busy ? <Loader2 className="animate-spin" /> : <RotateCcw />}
            </button>
          )}
        </div>
        <Link
          href={`/materi/${id}`}
          aria-label="Kembali ke materi"
          className="hidden h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-muted sm:inline-flex"
        >
          <ArrowLeft className="size-4" /> <span className="max-md:hidden">Materi</span>
        </Link>
      </div>

      {/* Desktop: kepala ringkas (judul + keterangan di kiri, Peta/Daftar di kanan), lalu tab pil bab */}
      <div className="shrink-0 max-lg:hidden">
        <BackToMaterial id={id} title={material} className="mb-3" />
        <div className="mb-4 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[30px] font-bold leading-tight">Mind Map</h1>
            <div className="mt-1 min-h-6 text-sm text-muted">
              {tab < 0 ? (
                <p>Semua bab dalam satu peta. Klik simpul bab untuk membuka mind map lengkapnya.</p>
              ) : generating ? (
                <p>
                  Bab {tab + 1} dari {chapters.length}
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Bab {tab + 1} · <b className="text-ink">{countDescendants(tree!)}</b> konsep
                  </span>
                  {regen && (
                    <button
                      type="button"
                      onClick={() => retry(tab, true)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 font-semibold text-muted transition-colors hover:text-primary disabled:opacity-60"
                    >
                      {busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                      {busy ? "Membuat ulang…" : "Buat ulang"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          <ModeSwitch mode={mode} onChange={setMode} className="shrink-0" />
        </div>
        <div role="tablist" aria-label="Pilih bab" className="mb-3 flex gap-2 overflow-x-auto px-0.5 pb-2.5 pt-0.5">
          <TabButton index={-1} active={tab === -1} onClick={() => open(-1)}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", tab === -1 ? "bg-on-primary/20" : "bg-primary-soft text-primary")}>
              <MindMapIcon className="size-4" strokeWidth={1.8} />
            </span>
            Ringkasan
          </TabButton>
          {chapters.map((c, i) => (
            <TabButton key={i} index={i} active={tab === i} onClick={() => open(i)} title={c.title}>
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", tab === i ? "bg-on-primary/20" : "bg-raised text-muted")}>{i + 1}</span>
              <span className="max-w-[200px] truncate">{c.title}</span>
              {jobs[i] ? (
                <Loader2 className="size-4 shrink-0 animate-spin opacity-80" aria-label="Sedang dibuat" />
              ) : stale.has(i) ? (
                <span className="size-2 shrink-0 rounded-full bg-sun" aria-label="Catatan sudah berubah" />
              ) : null}
            </TabButton>
          ))}
        </div>

      </div>

      <div className="shrink-0 max-lg:px-3">
        {tab >= 0 && error && (
          <Notice tone="danger">
            AI gagal membuat mind map ({error}). Sementara ditampilkan peta dari subjudul catatan.{" "}
            <button type="button" onClick={() => retry(tab)} className="font-bold underline underline-offset-2">
              Coba lagi
            </button>
          </Notice>
        )}
        {tab >= 0 && !error && stale.has(tab) && maps[tab] && (
          <Notice tone="sun">
            Catatan bab ini sudah diubah sejak mind map dibuat.{" "}
            <button type="button" onClick={() => retry(tab)} disabled={busy} className="font-bold underline underline-offset-2 disabled:opacity-60">
              {busy ? "Memperbarui…" : "Perbarui mind map"}
            </button>
          </Notice>
        )}
      </div>

      <div
        id="mm-panel"
        role="tabpanel"
        aria-labelledby={`mm-tab-${tab}`}
        className="min-h-0 flex-1 max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:px-3 max-lg:pb-3"
      >
        {!tree ? (
          <Generating title={chapter!.title} />
        ) : mode === "daftar" ? (
          <Outline key={`${tab}-${rev[tab] ?? 0}`} tree={tree} onChapter={tab < 0 ? open : undefined} />
        ) : (
          <MindMapView
            key={tab < 0 ? "ringkasan" : `bab-${tab}-${rev[tab] ?? 0}-${error ? "cadangan" : "ai"}`}
            tree={tree}
            name={name}
            actions={actions}
            storageKey={`mhs_mindmap:${id}:${tab < 0 ? "ringkasan" : `${tab}:${treeSignature(tree)}`}`}
            className={MAP_FILL}
          />
        )}
      </div>

      {/* Lewat portal: di HP halaman ini punya lapisan sendiri (fixed z-20), popup di dalamnya akan kalah dari tombol menu aplikasi */}
      {picking &&
        createPortal(
        <Modal title="Pilih bab" description="Mind map tiap bab dibuat AI saat pertama dibuka, lalu tersimpan." onClose={() => setPicking(false)}>
          <ul className="-mx-1 mt-4 max-h-[min(60dvh,480px)] space-y-1.5 overflow-y-auto overscroll-contain px-1 py-0.5">
            {[-1, ...chapters.map((_, i) => i)].map((i) => {
              const on = i === tab;
              return (
                <li key={i}>
                  <button
                    type="button"
                    autoFocus={on}
                    onClick={() => {
                      setPicking(false);
                      open(i);
                    }}
                    className={cn(
                      "flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 px-2.5 py-2 text-left transition-colors",
                      on ? "border-primary/50 bg-primary-soft" : "border-line bg-card hover:border-primary/40",
                    )}
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl text-xs font-bold", on ? "bg-primary text-on-primary" : "bg-raised text-muted")}>
                      {i < 0 ? <MindMapIcon className="size-4" strokeWidth={1.8} /> : i + 1}
                    </span>
                    <span className={cn("min-w-0 flex-1 text-sm font-semibold leading-snug [overflow-wrap:anywhere]", on && "text-primary")}>
                      {i < 0 ? "Ringkasan semua bab" : chapters[i].title}
                    </span>
                    {i >= 0 && status(i)}
                  </button>
                </li>
              );
            })}
          </ul>
        </Modal>,
          document.getElementById("app-overlays") ?? document.body,
        )}
    </div>
  );
}

function TabButton({ index, active, onClick, title, children }: { index: number; active: boolean; onClick: () => void; title?: string; children: React.ReactNode }) {
  return (
    <button
      id={`mm-tab-${index}`}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls="mm-panel"
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border-2 pl-1 pr-4 text-sm font-semibold transition-colors pointer-coarse:h-11",
        active ? "btn-3d border-transparent bg-primary text-on-primary" : "border-line bg-card text-ink hover:border-primary/50",
      )}
    >
      {children}
    </button>
  );
}

/** Peta | Daftar. Di HP selebar layar; di layar sedang hanya ikon supaya muat satu baris. */
function ModeSwitch({ mode, onChange, className }: { mode: Mode; onChange: (m: Mode) => void; className?: string }) {
  return (
    <div role="group" aria-label="Tampilan" className={cn("flex rounded-full border-2 border-line bg-card p-1 dark:bg-raised", className)}>
      {MODES.map((m) => (
        <button
          key={m.key}
          type="button"
          aria-pressed={mode === m.key}
          aria-label={m.label}
          onClick={() => onChange(m.key)}
          title={m.label}
          className={cn(
            "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors sm:px-3.5 pointer-coarse:h-10",
            mode === m.key ? "bg-raised text-ink dark:bg-paper" : "text-muted hover:text-ink",
          )}
        >
          <m.icon className="size-4 shrink-0" strokeWidth={1.8} />
          <span className="sm:max-md:hidden">{m.label}</span>
        </button>
      ))}
    </div>
  );
}

function Notice({ tone, children }: { tone: "danger" | "sun"; children: React.ReactNode }) {
  return (
    <p role="status" className={cn("mb-3 flex items-start gap-2 rounded-2xl px-4 py-2.5 text-sm", tone === "danger" ? "bg-danger-soft text-danger" : "bg-sun-soft text-sun")}>
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Menunggu peta AI: kerangka pohon yang berdenyut. */
function Generating({ title }: { title: string }) {
  const leaves = [18, 46, 74, 102];
  return (
    <div className={cn(MAP_FILL, "grid place-items-center overflow-hidden rounded-3xl border-2 border-line bg-card px-6 text-center")}>
      <div className="fade-up flex flex-col items-center">
        <svg viewBox="0 0 200 120" className="w-[200px]" aria-hidden>
          {leaves.map((y, i) => (
            <path key={i} d={`M62 60C92 60 92 ${y} 122 ${y}`} className="animate-pulse fill-none stroke-line" strokeWidth={2.5} style={{ animationDelay: `${i * 150}ms` }} />
          ))}
          <rect x="8" y="46" width="56" height="28" rx="10" className="animate-pulse fill-primary" />
          {leaves.map((y, i) => (
            <rect key={i} x="122" y={y - 10} width={70 - (i % 2) * 14} height="20" rx="8" className="animate-pulse fill-raised stroke-line" strokeWidth={1.5} style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </svg>
        <p className="mt-5 font-semibold">AI sedang menyusun mind map…</p>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Merangkum konsep penting dari catatan “{title}”. Biasanya 10–30 detik; boleh buka tab lain sambil menunggu.
        </p>
      </div>
    </div>
  );
}

/** Tampilan Daftar: isi peta sebagai kerangka bertingkat, lebih nyaman dibaca di layar kecil. */
function Outline({ tree, onChapter }: { tree: MindNode; onChapter?: (i: number) => void }) {
  return (
    <div className="rounded-3xl border-2 border-line bg-card p-5 sm:p-7">
      <h2 className="text-xl font-bold leading-snug [overflow-wrap:anywhere]">{tree.label}</h2>
      {tree.note && <Markdown className="mt-1 text-muted [--reading-size:14.5px] prose-p:my-0">{tree.note}</Markdown>}
      <ol className="stagger mt-5 grid grid-cols-1 items-start gap-3 md:grid-cols-2">
        {(tree.children ?? []).map((b, i) => {
          const c = `var(--${BRANCH_TONES[i % BRANCH_TONES.length]})`;
          return (
            <li key={i} className="min-w-0 rounded-2xl border-2 border-line bg-card p-4 shadow-[0_3px_0_var(--line)]">
              <div className="flex items-start gap-2.5">
                <span className="mt-[7px] size-2.5 shrink-0 rounded-full" style={{ background: c }} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug [overflow-wrap:anywhere]" style={{ color: c }}>{b.label}</p>
                  {b.note && <Note>{b.note}</Note>}
                </div>
              </div>
              {!!b.children?.length && (
                <ul className="ml-[4px] mt-3 space-y-2.5 border-l-2 pl-4" style={{ borderColor: c }}>
                  {b.children.map((t, j) => (
                    <li key={j}>
                      <p className="text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{t.label}</p>
                      {t.note && <Note>{t.note}</Note>}
                      {!!t.children?.length && (
                        <ul className="mt-1.5 space-y-1">
                          {t.children.map((l, k) => (
                            <li key={k} className="flex gap-2 text-[13px] leading-snug">
                              <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-muted/60" />
                              <span className="min-w-0 [overflow-wrap:anywhere]">
                                <span className="font-medium text-ink">{l.label}</span>
                                {l.note && <span className="text-muted"> — {l.note}</span>}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {onChapter && b.chapter !== undefined && (
                <button type="button" onClick={() => onChapter(b.chapter!)} className={cn(chip, "mt-3.5")}>
                  <MindMapIcon strokeWidth={1.8} /> Buka mind map bab
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Note({ children }: { children: string }) {
  return <Markdown className="mt-0.5 text-muted [--reading-size:13.5px] prose-p:my-0 prose-p:leading-snug">{children}</Markdown>;
}
