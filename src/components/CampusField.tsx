"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Campus = { code: string; name: string; province: string; domain?: string };

export function CampusField({
  id, name, code, onChange, placeholder, className,
}: {
  id: string;
  name: string;
  code: string;
  onChange: (name: string, code: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Campus[]>([]);
  const [active, setActive] = useState(0);
  const [fetchedFor, setFetchedFor] = useState("");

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

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function pick(campus: Campus) {
    onChange(campus.name, campus.code);
    setOpen(false);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") return setOpen(false);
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
          onFocus={() => name.trim().length >= 2 && setOpen(true)}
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
          className={cn("w-full rounded-xl border border-line bg-card py-2.5 pl-10 pr-10 text-[16px] sm:text-sm text-ink placeholder:text-muted outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15", className)}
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
