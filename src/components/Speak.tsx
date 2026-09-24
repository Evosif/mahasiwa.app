"use client";

import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ucapkan teks bahasa Inggris dengan suara bawaan browser (tanpa biaya API). */
export function speak(text: string, rate = 0.9) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === "en-US") ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text, className, label }: { text: string; className?: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-md p-1.5 text-muted transition hover:bg-raised hover:text-primary", className)}
      aria-label={`Dengarkan pelafalan "${text}"`}
      title="Dengarkan"
    >
      <Volume2 className="size-4" />
      {label && <span className="text-xs font-semibold">{label}</span>}
    </button>
  );
}
