/** Pilihan onboarding — dipakai di UI, validasi API, dan prompt AI. */

export const LEVELS = [
  { key: "sma", label: "SMA / SMK", emoji: "🎒" },
  { key: "d3", label: "Diploma (D3/D4)", emoji: "🛠️" },
  { key: "s1", label: "Sarjana (S1)", emoji: "🎓" },
  { key: "s2", label: "Magister / Doktor", emoji: "🔬" },
  { key: "umum", label: "Belajar mandiri", emoji: "📚" },
] as const;

export const FIELDS = [
  { key: "teknik", label: "Teknik & IT", emoji: "💻" },
  { key: "kesehatan", label: "Kesehatan & Kedokteran", emoji: "🩺" },
  { key: "ekonomi", label: "Ekonomi & Bisnis", emoji: "📈" },
  { key: "hukum", label: "Hukum", emoji: "⚖️" },
  { key: "sosial", label: "Sosial & Humaniora", emoji: "🌏" },
  { key: "mipa", label: "MIPA / Sains", emoji: "🧪" },
  { key: "pendidikan", label: "Pendidikan / Keguruan", emoji: "🍎" },
  { key: "tbi", label: "Pendidikan Bahasa (Inggris, Arab, dll.)", emoji: "🗣️" },
  { key: "agama", label: "Agama & Studi Islam", emoji: "🕌" },
  { key: "pertanian", label: "Pertanian & Lingkungan", emoji: "🌱" },
  { key: "seni", label: "Seni & Desain", emoji: "🎨" },
  { key: "lainnya", label: "Lainnya", emoji: "✨" },
] as const;

export const GOALS = [
  { key: "ujian", label: "Lulus UTS / UAS dengan nilai bagus", emoji: "📝" },
  { key: "paham", label: "Benar-benar paham materi kuliah", emoji: "💡" },
  { key: "tugas", label: "Mengerjakan tugas lebih cepat", emoji: "⚡" },
  { key: "ipk", label: "Menaikkan IPK", emoji: "🏆" },
  { key: "skripsi", label: "Persiapan skripsi / tugas akhir", emoji: "📖" },
  { key: "speaking", label: "Lancar berbahasa Inggris", emoji: "🗣️" },
  { key: "writing", label: "Menulis makalah & skripsi lebih baik", emoji: "✍️" },
  { key: "ppl", label: "Persiapan microteaching / PPL", emoji: "👩‍🏫" },
  { key: "toefl", label: "Skor TOEFL / IELTS", emoji: "🎯" },
  { key: "skill", label: "Belajar skill baru", emoji: "🚀" },
] as const;

export const DAILY = [
  { minutes: 10, label: "Santai", desc: "10 menit / hari", xp: 20, emoji: "🐢" },
  { minutes: 20, label: "Normal", desc: "20 menit / hari", xp: 40, emoji: "🚶" },
  { minutes: 30, label: "Serius", desc: "30 menit / hari", xp: 60, emoji: "🏃" },
  { minutes: 60, label: "Intens", desc: "60 menit / hari", xp: 100, emoji: "🔥" },
] as const;

export const STUDY_TIMES = [
  { key: "pagi", label: "Pagi", desc: "05.00 – 10.00", emoji: "🌅" },
  { key: "siang", label: "Siang", desc: "10.00 – 15.00", emoji: "☀️" },
  { key: "sore", label: "Sore", desc: "15.00 – 18.00", emoji: "🌇" },
  { key: "malam", label: "Malam", desc: "18.00 – 22.00", emoji: "🌙" },
  { key: "larut", label: "Larut malam", desc: "di atas 22.00", emoji: "🦉" },
] as const;

export const STYLES = [
  { key: "analogi", label: "Pakai contoh & analogi sehari-hari", emoji: "🍕", prompt: "gunakan analogi dan contoh dari kehidupan sehari-hari" },
  { key: "bertahap", label: "Langkah demi langkah", emoji: "🪜", prompt: "jelaskan bertahap langkah demi langkah" },
  { key: "ringkas", label: "Poin-poin singkat & padat", emoji: "⚡", prompt: "buat penjelasan ringkas dalam poin-poin padat" },
  { key: "visual", label: "Tabel, diagram & perbandingan", emoji: "📊", prompt: "sering gunakan tabel, perbandingan, dan struktur visual" },
  { key: "mendalam", label: "Mendalam & teknis", emoji: "🔬", prompt: "berikan penjelasan mendalam dan teknis beserta istilah ilmiahnya" },
  { key: "latihan", label: "Banyak latihan soal", emoji: "✍️", prompt: "sertakan contoh soal/latihan singkat untuk menguji pemahaman" },
] as const;

export const TONES = [
  { key: "santai", label: "Santai kayak teman", desc: "\"Oke, jadi gini lho…\"", emoji: "😎" },
  { key: "formal", label: "Sopan & formal", desc: "\"Baik, mari kita bahas…\"", emoji: "👔" },
] as const;

export type Preferences = {
  level?: string | null;
  field?: string | null;
  goals?: string[];
  dailyMinutes?: number | null;
  studyTime?: string | null;
  styles?: string[];
  tone?: string | null;
};

export function dailyXpGoal(minutes?: number | null) {
  return DAILY.find((d) => d.minutes === minutes)?.xp ?? 40;
}

const label = <T extends { key: string; label: string }>(list: readonly T[], key?: string | null) =>
  list.find((x) => x.key === key)?.label;

/**
 * Profil murid + cara mendampinginya, disisipkan ke system prompt AI.
 * Preferensi dipakai untuk memahami & menyesuaikan diri dengan pengguna — bukan untuk membatasi fitur.
 */
export function preferencesPrompt(name: string, p?: Preferences | null, extra?: { university?: string | null }) {
  if (!p) return "";
  const lv = label(LEVELS, p.level);
  const fd = label(FIELDS, p.field);
  const goals = (p.goals ?? []).map((g) => label(GOALS, g)).filter(Boolean);
  const styles = (p.styles ?? []).map((s) => STYLES.find((x) => x.key === s)?.prompt).filter(Boolean);
  const time = STUDY_TIMES.find((t) => t.key === p.studyTime);

  const profile = [`Nama panggilan: ${name}.`];
  if (lv || fd) profile.push(`Jenjang: ${lv ?? "-"}; bidang studi: ${fd ?? "-"}${extra?.university ? `; kampus: ${extra.university}` : ""}.`);
  if (goals.length) profile.push(`Tujuan belajarnya: ${goals.join("; ")}.`);
  if (p.dailyMinutes) profile.push(`Waktu belajar per hari sekitar ${p.dailyMinutes} menit${time ? `, biasanya ${time.label.toLowerCase()} (${time.desc})` : ""}.`);
  if (styles.length) profile.push(`Ia paling mudah paham bila kamu: ${styles.join("; ")}.`);

  const guide = [
    "Dampingi dia seperti guru atau mentor yang peka dan memahami muridnya: tangkap latar belakang, tujuan, dan kesulitannya dari profil ini dan dari pertanyaannya.",
    "Sesuaikan kedalaman, istilah, dan contoh dengan jenjangnya. Bila materinya di luar bidang studinya, jembatani dengan contoh dari bidangnya sendiri.",
    "Kaitkan penjelasan dengan tujuan belajarnya bila relevan (misalnya ujian, tugas, skripsi, atau kemampuan bahasa).",
    "Bila ia terlihat bingung, lelah, atau cemas, tanggapi dengan empati singkat lalu pecah masalahnya jadi langkah kecil — jangan menggurui atau berceramah.",
    "Ajak ia berpikir: sesekali beri pertanyaan balik atau cek pemahaman singkat, dan beri semangat secukupnya saat ia berhasil.",
    "Jangan membacakan isi profil ini kepadanya; cukup gunakan untuk menyesuaikan jawaban.",
  ];
  if (p.dailyMinutes && p.dailyMinutes <= 10) guide.push("Waktunya terbatas: utamakan inti yang paling penting dulu.");
  if (p.studyTime === "larut") guide.push("Ia sering belajar larut malam: jaga penjelasan tetap padat dan mudah dicerna.");
  if (p.field === "tbi" || (p.goals ?? []).some((g) => ["speaking", "toefl", "writing"].includes(g)))
    guide.push("Ia sedang mengasah bahasa asing: bila relevan sisipkan istilah atau contoh kalimat dalam bahasa Inggris (atau bahasa yang dipelajarinya).");
  guide.push(
    p.tone === "formal"
      ? "Gunakan bahasa Indonesia yang sopan dan formal."
      : "Gunakan bahasa Indonesia yang santai dan akrab seperti teman belajar (boleh 'kamu'), tetap jelas dan tidak alay.",
  );

  return `\n\nPROFIL MURID:\n${profile.join("\n")}\n\nCARA MENDAMPINGI:\n${guide.map((g) => `- ${g}`).join("\n")}`;
}
