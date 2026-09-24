import { withAuth, jsonError } from "@/lib/api";
import { chatStream } from "@/lib/ai";
import { TOOLS, type ToolKey } from "@/lib/english";

export const maxDuration = 60;

/** Alat cepat (terjemah, grammar, parafrase, jelaskan) — stream teks, tanpa disimpan. */
export const POST = withAuth(async (req) => {
  const { tool, text } = await req.json();
  if (!(tool in TOOLS)) return jsonError("Alat tidak dikenal");
  const input = String(text ?? "").trim();
  if (!input) return jsonError("Tulis teks terlebih dahulu");
  if (input.length > 8000) return jsonError("Teks terlalu panjang (maks 8.000 karakter)");
  const stream = await chatStream(
    [
      { role: "system", content: TOOLS[tool as ToolKey].system },
      { role: "user", content: input },
    ],
    undefined,
    { temperature: 0.3 },
  );
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
});
