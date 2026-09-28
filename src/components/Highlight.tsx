const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Sorot bagian teks yang cocok dengan `query` (tanpa beda huruf besar/kecil). Dipakai hasil pencarian & Istilah. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  return (
    <>
      {text.split(new RegExp(`(${escape(q)})`, "ig")).map((p, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-primary-soft px-0.5 font-semibold text-primary">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}
