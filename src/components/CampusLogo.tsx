"use client";

import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export function CampusLogo({ name, domain, className }: { name: string; domain?: string; className?: string }) {
  const sharedHosts = ["facebook.com", "instagram.com", "blogspot.com", "wordpress.com", "gmail.com", "s.id"];
  const iconDomain = domain && !sharedHosts.some((host) => domain === host || domain.endsWith("." + host)) ? domain : undefined;
  const [failed, setFailed] = useState(false);
  const iconUrl = iconDomain && !failed ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(iconDomain)}&sz=128` : "";

  return (
    <span className={cn("grid size-11 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-card", className)}>
      {iconUrl ? (
        // API favicon menemukan ikon yang diumumkan situs kampus tanpa menebak path-nya.
        // Ikon kecil dari domain luar: <img> biasa cukup, next/image tidak perlu.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={iconUrl}
          alt={`Ikon ${name}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-full object-contain p-1.5"
          onError={() => setFailed(true)}
        />
      ) : (
        <GraduationCap className="size-5 text-primary" aria-hidden="true" />
      )}
    </span>
  );
}
