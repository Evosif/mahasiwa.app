/**
 * Utilitas untuk keluaran JSON dari AI: perbaiki escape backslash LaTeX lalu parse. Murni (tanpa server) supaya
 * mudah diuji unit — dipakai `chatJSON` di src/lib/ai.ts.
 */

// Perintah LaTeX yang huruf awalnya kebetulan escape JSON sah (\n, \t, \r, \b, \f), mis. "\neg" → baris baru + "eg".
const LATEX_ESCAPE_LIKE = new Set(
  "neg ne neq nu nabla not notin ni nmid nsubseteq times to tau theta text textbf textit tan tanh top triangle therefore tilde right rightarrow rho rfloor rceil rangle rvert beta bar bmod binom bot bigcup bigcap bullet backslash frac forall flat frown".split(
    " ",
  ),
);

/**
 * AI sering lupa menggandakan backslash LaTeX di dalam string JSON (\cap, \{, \,); perbaiki sebelum di-parse.
 * Escape JSON sah (\n, \t, é, …) dibiarkan, kecuali perintah LaTeX di LATEX_ESCAPE_LIKE.
 */
export function fixLatexEscapes(json: string) {
  return json.replace(/(?<!\\)((?:\\\\)*)\\(u[0-9a-fA-F]{4}|[a-zA-Z]+|[^"\\/])/g, (m, pre: string, name: string) =>
    /^u[0-9a-fA-F]{4}$/.test(name) || ("ntrbf".includes(name[0]) && !LATEX_ESCAPE_LIKE.has(name)) ? m : `${pre}\\\\${name}`,
  );
}

/** Ambil JSON dari jawaban AI: buang pembungkus blok kode, perbaiki escape, lalu parse. */
export function extractJSON(raw: string) {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fixLatexEscapes(fenced ? fenced[1] : raw);
  const start = body.search(/[[{]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  return JSON.parse(start >= 0 && end > start ? body.slice(start, end + 1) : body);
}
