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
  { key: "analogi", label: "Pakai contoh & analogi sehari-hari", emoji: "🍕", prompt: "untuk konsep yang abstrak, beri contoh nyata atau analogi sehari-hari yang benar-benar memperjelas, lalu jelaskan kaitannya secara eksplisit (jangan dipaksakan)" },
  { key: "bertahap", label: "Langkah demi langkah", emoji: "🪜", prompt: "uraikan proses dan penyelesaian sebagai langkah bernomor, satu langkah satu ide" },
  { key: "ringkas", label: "Poin-poin singkat & padat", emoji: "⚡", prompt: "tulis padat: kalimat pendek dan poin-poin tanpa basa-basi, tetapi tiap poin tetap kalimat lengkap yang bisa dipahami sendiri" },
  { key: "visual", label: "Tabel, diagram & perbandingan", emoji: "📊", prompt: "sering pakai tabel perbandingan, klasifikasi, dan skema teks sederhana" },
  { key: "mendalam", label: "Mendalam & teknis", emoji: "🔬", prompt: "bahas mekanismenya secara mendalam dan teknis beserta istilah ilmiahnya" },
  { key: "latihan", label: "Banyak latihan soal", emoji: "✍️", prompt: "sertakan contoh soal beserta pembahasannya untuk menguji pemahaman" },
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

// Aturan konkret per jawaban onboarding. Tujuannya AI "mengenal" muridnya: cara menulis catatan, panjang,
// contoh, bahasa, dan soal mengikuti orangnya — bukan jawaban yang sama untuk semua orang.
const LEVEL_RULES: Record<string, string> = {
  sma: "Anggap ia baru mengenal topik ini: mulai dari dasar, definisikan setiap istilah baru dengan kata sehari-hari, dan hindari jargon yang tidak dijelaskan.",
  d3: "Tekankan penerapan praktis dan prosedur kerja di lapangan; teori secukupnya untuk memahami praktiknya.",
  s1: "Seimbangkan konsep, alasan di baliknya, dan penerapannya; pakai istilah akademik yang lazim beserta artinya.",
  s2: "Boleh mendalam dan kritis: bahas asumsi, keterbatasan, perdebatan teori, dan kaitannya dengan penelitian; pakai istilah ilmiah.",
  umum: "Ia belajar mandiri: jelaskan dari dasar dengan bahasa awam dan tunjukkan manfaat nyatanya.",
};

const FIELD_WORLD: Record<string, string> = {
  teknik: "sistem, perangkat, kode program, dan proyek rekayasa",
  kesehatan: "kasus pasien, praktik klinis, dan kesehatan masyarakat",
  ekonomi: "bisnis, UMKM, pasar, keuangan pribadi, dan data ekonomi Indonesia",
  hukum: "kasus nyata, pasal, putusan, dan situasi hukum sehari-hari",
  sosial: "fenomena sosial, budaya, dan kehidupan masyarakat Indonesia",
  mipa: "eksperimen, pengamatan alam, dan perhitungan",
  pendidikan: "situasi kelas, cara mengajar, dan perilaku siswa",
  tbi: "contoh kalimat, percakapan, dan pengajaran bahasa",
  agama: "kehidupan beragama, kajian sumber/kitab, serta ibadah dan muamalah",
  pertanian: "lahan, tanaman, ternak, dan isu lingkungan",
  seni: "karya, proses kreatif, dan desain",
};

const GOAL_RULES: Record<string, string> = {
  ujian: "Tandai bagian yang sering keluar di ujian (misalnya \"⚠️ Sering keluar di ujian\") dan jebakan yang sering membuat salah.",
  ipk: "Tonjolkan konsep inti yang paling menentukan nilai dan beri tips mengerjakan soalnya.",
  paham: "Utamakan intuisi dan \"kenapa\"-nya, bukan hafalan; hubungkan antar konsep.",
  tugas: "Tunjukkan cara menerapkan konsep untuk mengerjakan tugas (langkah atau kerangka berpikir), tetap mendidik.",
  skripsi: "Kaitkan konsep dengan penelitian: variabel, metode, atau celah penelitian yang bisa diangkat.",
  writing: "Contohkan cara menuliskan konsep penting dalam kalimat akademik yang rapi.",
  speaking: "Sertakan padanan bahasa Inggris untuk istilah penting.",
  toefl: "Sertakan padanan bahasa Inggris dan kosakata akademik untuk istilah penting.",
  ppl: "Beri ide cara mengajarkan konsep ini ke siswa (aktivitas singkat atau pertanyaan pemantik).",
  skill: "Arahkan ke praktik: apa yang bisa langsung dicoba.",
};

const LENGTH_RULES: Record<number, string> = {
  10: "Waktunya hanya ±10 menit per hari: taruh inti di awal tiap bagian dan buat ringkasan yang jelas, tetapi tetap jelaskan semua konsep penting.",
  20: "Waktunya ±20 menit per hari: inti dulu, lalu penjelasan dan contoh.",
  30: "Waktunya ±30 menit per hari: boleh menambah contoh dan kaitan antarkonsep.",
  60: "Waktunya ±60 menit per hari: boleh lebih mendalam (mekanisme, contoh tambahan, latihan).",
};

/**
 * Profil murid dari jawaban onboarding + aturan penyesuaian konkret, disisipkan ke system prompt semua fitur AI
 * (catatan bab, chat, kuis, flashcard, prediksi). Preferensi untuk menyesuaikan, bukan membatasi fitur.
 */
export function preferencesPrompt(name: string, p?: Preferences | null, extra?: { university?: string | null }) {
  if (!p) return "";
  const lv = label(LEVELS, p.level);
  const fd = label(FIELDS, p.field);
  const goals = (p.goals ?? []).map((g) => label(GOALS, g)).filter(Boolean);
  const styles = (p.styles ?? []).map((s) => STYLES.find((x) => x.key === s)).filter((s) => !!s);
  const time = STUDY_TIMES.find((t) => t.key === p.studyTime);

  const profile = [`Nama panggilan: ${name}.`];
  if (lv || fd) profile.push(`Jenjang: ${lv ?? "-"}; bidang studi: ${fd ?? "-"}${extra?.university ? `; kampus: ${extra.university}` : ""}.`);
  if (goals.length) profile.push(`Tujuan belajarnya: ${goals.join("; ")}.`);
  if (p.dailyMinutes) profile.push(`Waktu belajar per hari sekitar ${p.dailyMinutes} menit${time ? `, biasanya ${time.label.toLowerCase()} (${time.desc})` : ""}.`);
  if (styles.length) profile.push(`Cara belajar yang ia pilih: ${styles.map((s) => s.label).join("; ")}.`);
  profile.push(`Gaya bahasa yang ia pilih: ${p.tone === "formal" ? "sopan & formal" : "santai seperti teman"}.`);

  const adapt: string[] = [];
  if (p.level && LEVEL_RULES[p.level]) adapt.push(LEVEL_RULES[p.level]);
  if (p.field && FIELD_WORLD[p.field])
    adapt.push(
      `Bila materinya sesuai bidangnya, ambil contoh dan studi kasus dari dunia ${FIELD_WORLD[p.field]}. Bila materinya dari bidang lain, JANGAN memaksakan contoh atau istilah dari bidangnya; pakai contoh sehari-hari yang mudah dipahami siapa pun.`,
    );
  for (const g of p.goals ?? []) if (GOAL_RULES[g]) adapt.push(GOAL_RULES[g]);
  for (const s of styles) adapt.push(`Karena ia memilih "${s.label}": ${s.prompt}.`);
  if (p.dailyMinutes && LENGTH_RULES[p.dailyMinutes]) adapt.push(LENGTH_RULES[p.dailyMinutes]);
  if (p.studyTime === "larut") adapt.push("Ia sering belajar larut malam: jaga penjelasan tetap padat, ringan, dan mudah dicerna.");
  adapt.push(
    p.tone === "formal"
      ? "Gunakan bahasa Indonesia yang sopan dan formal (\"Anda\" atau tanpa kata ganti), tetap hangat."
      : "Gunakan bahasa Indonesia yang santai dan akrab seperti teman belajar (boleh \"kamu\"), tetap jelas, tanpa slang berlebihan, dan tidak alay.",
  );

  const guide = [
    "Dampingi dia seperti guru atau mentor yang peka dan memahami muridnya: tangkap latar belakang, tujuan, dan kesulitannya dari profil ini dan dari pertanyaannya.",
    "Bila ia terlihat bingung, lelah, atau cemas, tanggapi dengan empati singkat lalu pecah masalahnya jadi langkah kecil — jangan menggurui atau berceramah.",
    "Ajak ia berpikir: sesekali beri pertanyaan balik atau cek pemahaman singkat, dan beri semangat secukupnya saat ia berhasil.",
    `Hanya dalam percakapan (chat/tutor), sesekali (tidak setiap kali) sapa dengan nama panggilannya, ${name}. Di catatan bab, soal, flashcard, mind map, dan dokumen lain JANGAN menyapa atau menyebut namanya.`,
    "Jangan membacakan isi profil ini kepadanya; cukup gunakan untuk menyesuaikan jawaban.",
  ];

  return `\n\nPROFIL MURID (dari jawabannya saat mendaftar):\n${profile.map((x) => `- ${x}`).join("\n")}

SESUAIKAN ISI DENGAN MURID INI (utamakan aturan ini bila berbeda dengan gaya umum):\n${adapt.map((x) => `- ${x}`).join("\n")}

CARA MENDAMPINGI:\n${guide.map((g) => `- ${g}`).join("\n")}`;
}
