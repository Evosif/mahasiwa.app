import { Badge } from "./ui";

export type Correction = { original: string; corrected: string; explanation: string; type: string };

/** Teks asli dengan bagian yang dikoreksi ditandai dan diberi nomor. */
export function HighlightedText({ text, corrections }: { text: string; corrections: Correction[] }) {
  // Cari posisi tiap kutipan di teks, buang yang tumpang-tindih.
  const spans: { start: number; end: number; n: number }[] = [];
  corrections.forEach((c, i) => {
    if (!c.original) return;
    let from = 0;
    let idx = -1;
    while ((idx = text.indexOf(c.original, from)) !== -1) {
      const end = idx + c.original.length;
      if (!spans.some((s) => idx < s.end && end > s.start)) {
        spans.push({ start: idx, end, n: i + 1 });
        break;
      }
      from = idx + 1;
    }
  });
  spans.sort((a, b) => a.start - b.start);

  const parts: React.ReactNode[] = [];
  let pos = 0;
  for (const s of spans) {
    if (s.start > pos) parts.push(text.slice(pos, s.start));
    parts.push(
      <a key={s.start} href={`#c${s.n}`} className="rounded-sm bg-accent-soft text-ink underline decoration-accent decoration-wavy decoration-1 underline-offset-4">
        {text.slice(s.start, s.end)}
        <sup className="ml-0.5 font-sans text-[10px] font-bold text-accent no-underline">{s.n}</sup>
      </a>,
    );
    pos = s.end;
  }
  parts.push(text.slice(pos));
  return <p className="whitespace-pre-wrap text-[15px] leading-7">{parts}</p>;
}

export function CorrectionList({ corrections }: { corrections: Correction[] }) {
  if (!corrections.length) return <p className="text-sm text-muted">Tidak ada kesalahan berarti. Mantap!</p>;
  return (
    <ol className="space-y-3">
      {corrections.map((c, i) => (
        <li key={i} id={`c${i + 1}`} className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 target:border-accent">
          <div className="mb-2 flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">{i + 1}</span>
            <Badge tone="muted" className="capitalize">
              {c.type}
            </Badge>
          </div>
          <p className="text-sm">
            <span className="text-danger line-through decoration-1">{c.original}</span>
            <span className="mx-2 text-muted">→</span>
            <span className="font-semibold text-primary">{c.corrected}</span>
          </p>
          <p className="mt-1.5 text-sm text-muted">{c.explanation}</p>
        </li>
      ))}
    </ol>
  );
}
