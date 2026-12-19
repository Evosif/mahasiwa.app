"use client";

import { useEffect, useRef } from "react";

/**
 * Pembungkus hero landing: saat halaman dibuka panel jingga hampir selebar layar, lalu menyusut mulus ke ukuran panel
 * biasa selama 260px pertama halaman digulir (pemilik 2026-12-19: "diawal lebarnya hampir memenuhi layar user, pas
 * scroll baru ukurannya ke seperti yang sekarang"). Hanya menulis `--hero-p` (0 = penuh, 1 = ukuran biasa); jarak tepi,
 * lebar maksimum & lengkung sudut dihitung di CSS (`.hero-grow`). "Kurangi animasi": langsung ukuran biasa.
 */
export function HeroGrow({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.documentElement.dataset.motion === "reduce") {
      el.style.setProperty("--hero-p", "1");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const t = Math.min(1, Math.max(0, window.scrollY / 260));
      // melambat di ujung (ease-out) supaya berhentinya halus
      el.style.setProperty("--hero-p", (1 - (1 - t) * (1 - t)).toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  );
}
