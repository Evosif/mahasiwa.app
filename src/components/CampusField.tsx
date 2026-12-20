"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { CampusLogo } from "@/components/CampusLogo";

type Campus = { code: string; name: string; province: string; domain?: string };

/** Kolom kampus: cari lalu pilih dari daftar. Kampus yang sudah dipilih tampil sebagai kartu kecil + "Ganti", bukan kolom cari. */
export function CampusField({
  id, name, code, campus, onChange, placeholder, className, big = false,
}: {
  id: string;
  name: string;
  code: string;
  /** Detail kampus tersimpan (provinsi, domain untuk logo). */
  campus?: Campus;
  onChange: (name: string, code: string) => void;
  placeholder?: string;
  className?: string;
  /** Kolom besar ala Kenalan (48px, sudut 2xl, tepi 2px, tanpa cincin fokus) */
  big?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Campus[]>([]);
  const [active, setActive] = useState(0);
  const [fetchedFor, setFetchedFor] = useState("");
  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<Campus>();
  const detail = [picked, campus].find((c) => c?.code === code);

  useEffect(() => {
    if (!open || name.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/campuses?q=${encodeURIComponent(name)}`, { signal: controller.signal });
        if (!response.ok) return;
        const data: { campuses: Campus[] } = await response.json();
        setOptions(data.campuses);
        setActive(0);
        setFetchedFor(name);
      } catch {
        // Permintaan lama dibatalkan saat pengguna lanjut mengetik.
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [name, open]);

  // Draf kenalan dan mode ubah hanya menyimpan nama + kode kampus, jadi domain untuk logo hilang setelah
  // muat ulang. Ambil detail kampus sekali per kode (pencarian mendukung kode PDDikti).
  const lookedUp = useRef(new Set<string>());
  useEffect(() => {
    if (!code || detail || editing || lookedUp.current.has(code)) return;
    lookedUp.current.add(code);
    fetch(`/api/campuses?q=${encodeURIComponent(code)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { campuses?: Campus[] } | null) => {
        const found = data?.campuses?.[0];
        if (found?.code === code) setPicked((current) => (current?.code === code ? current : found));
      })
      .catch(() => {
        // Detail tidak wajib: tanpa domain, logo kampus memakai ikon cadangan.
      });
  }, [code, detail, editing]);

  useEffect(() => {
    if (!open && !editing) return;
    const close = (event: MouseEvent) => {
      if (root.current?.contains(event.target as Node)) return;
      setOpen(false);
      setEditing(false); // batal ganti: kembali ke kampus terpilih (bila masih ada)
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, editing]);

  function pick(campus: Campus) {
    onChange(campus.name, campus.code);
    setPicked(campus);
    setOpen(false);
    setEditing(false);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setEditing(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return setOpen(true);
      if (!options.length) return;
      setActive((i) => (i + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    }
    if (event.key === "Enter" && open && options[active]) {
      event.preventDefault();
      pick(options[active]);
    }
  }

  if (code && !editing)
    return (
      <div ref={root} className={cn("flex items-center gap-3 border-line bg-card py-2 pl-2.5 pr-3", big ? "min-h-12 rounded-2xl border-2" : "rounded-xl border")}>
        <CampusLogo name={name} domain={detail?.domain} className="size-9! rounded-lg!" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-snug" title={name}>{name}</p>
          {detail?.province && <p className="truncate text-xs text-muted">{detail.province}</p>}
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={"Ganti kampus (" + name + ")"}
          className="shrink-0 rounded-lg px-1.5 py-1 text-sm font-semibold text-primary hover:underline pointer-coarse:min-h-[44px]"
        >
          Ganti
        </button>
      </div>
    );

  return (
    <div ref={root} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          id={id}
          value={name}
          onChange={(event) => {
            onChange(event.target.value, "");
            setOpen(true);
            setOptions([]);
            setFetchedFor("");
          }}
          onFocus={(event) => {
            if (editing) event.target.select();
            if (name.trim().length >= 2) setOpen(true);
          }}
          autoFocus={editing}
          onKeyDown={onKeyDown}
          placeholder={placeholder ?? "Cari nama / singkatan kampus"}
          maxLength={100}
          autoComplete="off"
          aria-label="Kampus atau sekolah"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && options.length > 0}
          aria-controls={open && options.length > 0 ? listId : undefined}
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          className={cn(
            "w-full border-line bg-card pl-10 pr-10 text-[16px] text-ink placeholder:text-muted outline-none transition focus:border-primary",
            big ? "h-12 rounded-2xl border-2 sm:text-[15px]" : "rounded-xl border py-2.5 focus:ring-4 focus:ring-primary/15 sm:text-sm",
            className,
          )}
        />
        {code && <Check className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-success" />}
      </div>
      {open && options.length > 0 && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-40 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-line bg-card p-1.5">
          {options.map((campus, index) => (
            <li key={campus.code} id={`${listId}-${index}`} role="option" aria-selected={campus.code === code}>
              <button
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(campus)}
                className={cn("w-full rounded-xl px-3.5 py-2.5 text-left text-sm", index === active && "bg-raised")}
              >
                <span className="block font-semibold">{campus.name}</span>
                <span className="block text-xs text-muted">{campus.province}{campus.domain ? ` · ${campus.domain}` : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && name.trim().length >= 2 && fetchedFor === name && options.length === 0 && (
        <p className="absolute inset-x-0 top-full z-40 mt-2 rounded-xl border border-line bg-card px-4 py-3 text-sm text-muted">
          Kampus tidak ditemukan. Kamu tetap bisa menulis nama sekolah.
        </p>
      )}
    </div>
  );
}
