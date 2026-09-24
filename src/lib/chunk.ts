/** Potong teks menjadi potongan ±size karakter, berusaha memotong di batas paragraf. */
export function chunkText(text: string, size = 1500, overlap = 150): string[] {
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    let end = Math.min(i + size, text.length);
    if (end < text.length) {
      const para = text.lastIndexOf("\n\n", end);
      const sentence = text.lastIndexOf(". ", end);
      const cut = para > i + size * 0.5 ? para : sentence > i + size * 0.5 ? sentence + 1 : end;
      end = cut;
    }
    const piece = text.slice(i, end).trim();
    if (piece) chunks.push(piece);
    if (end >= text.length) break;
    i = Math.max(end - overlap, i + 1);
  }
  return chunks;
}
