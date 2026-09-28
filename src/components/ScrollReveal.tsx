"use client";

import { useEffect } from "react";

/* Bagian ber-[data-reveal] muncul saat digulir ke layar. Hanya elemen yang masih di bawah layar saat
   halaman dibuka yang disembunyikan dulu, jadi tanpa JavaScript (atau yang sudah terlihat) tetap tampil.
   data-reveal="stagger" = anak-anaknya muncul bergantian (.stagger). */
export function ScrollReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!("IntersectionObserver" in window)) return;

    const show = (el: HTMLElement) => {
      el.classList.remove("reveal-pending");
      el.classList.add(el.dataset.reveal === "stagger" ? "stagger" : "fade-up");
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          show(e.target as HTMLElement);
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    for (const el of els) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue;
      el.classList.add("reveal-pending");
      io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  return null;
}
