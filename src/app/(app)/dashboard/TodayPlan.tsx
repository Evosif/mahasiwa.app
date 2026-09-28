"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, FileText, Lightbulb, Plus, Target, X } from "lucide-react";
import { BabIcon, FlashcardsIcon } from "@/components/NoteIcons";
import { NewMaterialButton } from "@/components/NewMaterial";
import type { PlanTask } from "@/lib/plan";
import { cn } from "@/lib/utils";

const KIND = {
  review: { icon: FlashcardsIcon, tone: "bg-sun-soft text-sun" },
  read: { icon: BabIcon, tone: "bg-primary-soft text-primary" },
  explain: { icon: Lightbulb, tone: "bg-info-soft text-info" },
  start: { icon: Plus, tone: "bg-primary-soft text-primary" },
  exam: { icon: Target, tone: "bg-danger-soft text-danger" },
  sheet: { icon: FileText, tone: "bg-primary-soft text-primary" },
} as const;

// "Sembunyikan untuk hari ini" disimpan per perangkat (tanggal WIB)
const KEY = "mhs_plan_hidden";
const EVENT = "mhs-plan-hidden";
const todayWIB = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}
function hiddenToday() {
  try {
    return localStorage.getItem(KEY) === todayWIB();
  } catch {
    return false;
  }
}

function Task({ task, label }: { task: PlanTask; label?: string }) {
  const k = KIND[task.kind];
  const body = (
    <>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", k.tone)}>
        <k.icon className="size-[18px]" strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        {label && <span className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">{label}</span>}
        <span className="block truncate text-sm font-semibold group-hover:text-primary">{task.title}</span>
      </span>
      <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">{task.minutes} mnt</span>
      <ChevronRight className="size-4 shrink-0 text-muted max-sm:hidden" />
    </>
  );
  const cls = "group flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-1.5 text-left transition-colors hover:bg-raised pointer-coarse:min-h-[48px]";
  return task.kind === "start" ? (
    <NewMaterialButton className={cls}>{body}</NewMaterialButton>
  ) : (
    <Link href={task.href} className={cls}>
      {body}
    </Link>
  );
}

/**
 * Rencana belajar hari ini dalam satu baris ringkas: langkah berikutnya, ▾ untuk langkah lain, ✕ sembunyikan hari ini.
 * (Versi kartu besar dengan penjelasan dianggap mengganggu di desktop & HP.)
 */
export function TodayPlan({ tasks }: { tasks: PlanTask[] }) {
  const [open, setOpen] = useState(false);
  const hidden = useSyncExternalStore(subscribe, hiddenToday, () => false);
  const todo = tasks.filter((t) => !t.done);
  if (hidden || !todo.length) return null;
  const [first, ...rest] = todo;
  const icon = "grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:size-11";

  function hide() {
    try {
      localStorage.setItem(KEY, todayWIB());
    } catch {
      // penyimpanan diblokir: tetap tampil
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <section aria-label="Rencana belajar hari ini" className="fade-up mt-4 rounded-3xl border-2 border-line bg-card p-1.5 sm:p-2" style={{ animationDelay: "120ms" }}>
      <div className="flex items-center gap-0.5">
        <Task task={first} label={rest.length ? `Langkah berikutnya · 1 dari ${todo.length}` : "Langkah berikutnya"} />
        {rest.length > 0 && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Sembunyikan langkah lain" : `Lihat ${rest.length} langkah lain`} className={icon}>
            <ChevronDown className={cn("size-[18px] transition-transform", open && "rotate-180")} />
          </button>
        )}
        <button type="button" onClick={hide} aria-label="Sembunyikan rencana untuk hari ini" title="Sembunyikan hari ini" className={icon}>
          <X className="size-4" strokeWidth={1.8} />
        </button>
      </div>
      {open && (
        <ol className="mt-1 space-y-0.5 border-t border-line pt-1">
          {rest.map((t) => (
            <li key={t.key} className="flex">
              <Task task={t} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
