import { ImageResponse } from "next/og";
import { mascotMark } from "@/lib/app-icon";
import { SITE_TITLE } from "@/lib/site";

export const alt = SITE_TITLE;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Gambar pratinjau tautan (WhatsApp, Telegram, X) untuk halaman depan & halaman lain yang tidak punya gambar sendiri. */
export default function Image() {
  const chips = ["Catatan per bab", "Kuis & flashcard", "Prediksi soal UTS/UAS"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 60, padding: "0 90px", background: "#FFF1E6" }}>
        <div style={{ display: "flex", flexShrink: 0 }}>{mascotMark(300)}</div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: "#C2410C" }}>mahasiswa.app</div>
          <div style={{ display: "flex", marginTop: 14, fontSize: 62, fontWeight: 800, lineHeight: 1.1, color: "#1C263A" }}>Pahami materi kuliahmu, bukan sekadar hafal.</div>
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 30, gap: 12 }}>
            {chips.map((c) => (
              <div key={c} style={{ display: "flex", padding: "10px 20px", borderRadius: 999, background: "#ffffff", color: "#475569", fontSize: 24, fontWeight: 600 }}>
                {c}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
