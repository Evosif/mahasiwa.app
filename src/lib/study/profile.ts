import "server-only";
import { User } from "@/models/User";
import { QuizAttempt } from "@/models/Quiz";
import { preferencesPrompt } from "../onboarding";

/**
 * Profil & preferensi belajar pengguna (jawaban onboarding) + kondisi belajarnya akhir-akhir ini,
 * untuk dipersonalisasi di system prompt semua fitur AI.
 */
export async function userProfilePrompt(userId: string) {
  const [u, attempts] = await Promise.all([
    User.findById(userId).select("name university preferences onboarded streak").lean(),
    QuizAttempt.find({ userId, total: { $gt: 0 } }).sort({ createdAt: -1 }).limit(5).select("score total").lean(),
  ]);
  if (!u?.onboarded) return "";
  const notes: string[] = [];
  if (attempts.length >= 2) {
    const pct = Math.round((attempts.reduce((a, x) => a + (x.score ?? 0) / (x.total || 1), 0) / attempts.length) * 100);
    if (pct < 60) notes.push(`Rata-rata nilai ${attempts.length} kuis terakhirnya ${pct}%: perkuat dasarnya, beri contoh lebih banyak, dan beri semangat tanpa menghakimi.`);
    else if (pct >= 85) notes.push(`Rata-rata nilai ${attempts.length} kuis terakhirnya ${pct}%: ia sudah cukup kuat, boleh ditantang dengan pertanyaan yang lebih sulit.`);
  }
  if ((u.streak ?? 0) >= 3) notes.push(`Ia sedang menjaga streak belajar ${u.streak} hari; boleh sesekali diapresiasi.`);
  const recent = notes.length ? `\n\nKONDISI BELAJARNYA AKHIR-AKHIR INI:\n${notes.map((n) => `- ${n}`).join("\n")}` : "";
  return preferencesPrompt(u.name, u.preferences, { university: u.university }) + recent;
}
