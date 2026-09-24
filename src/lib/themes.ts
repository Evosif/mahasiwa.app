/** Tema slide presentasi — dipakai di preview web dan export PPTX. Warna hex tanpa '#'. */
export const SLIDE_THEMES = {
  biru: { name: "Biru Akademik", bg: "FFFFFF", title: "1E3A8A", text: "1F2937", accent: "2563EB", coverBg: "1E3A8A", coverText: "FFFFFF" },
  hijau: { name: "Hijau Segar", bg: "F7FDF9", title: "14532D", text: "1F2937", accent: "16A34A", coverBg: "166534", coverText: "FFFFFF" },
  ungu: { name: "Ungu Kreatif", bg: "FFFFFF", title: "4C1D95", text: "1F2937", accent: "7C3AED", coverBg: "5B21B6", coverText: "FFFFFF" },
  gelap: { name: "Gelap Elegan", bg: "111827", title: "F9FAFB", text: "D1D5DB", accent: "F59E0B", coverBg: "030712", coverText: "F9FAFB" },
} as const;

export type ThemeKey = keyof typeof SLIDE_THEMES;
export const isTheme = (t: unknown): t is ThemeKey => typeof t === "string" && t in SLIDE_THEMES;
