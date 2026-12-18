"use client";

/**
 * Mata kuliah terakhir yang dipakai saat membuat materi/prediksi (localStorage per perangkat).
 * Dipakai untuk mengisi pilihan secara cerdas: pengguna yang selalu mengunggah ke mata kuliah yang sama
 * tidak perlu memilih ulang setiap kali.
 */
export const LAST_COURSE_KEY = "mhs_last_course";

/**
 * Pilihan mata kuliah awal: dari halaman mata kuliah (`subject`) → mata kuliah terakhir → satu-satunya
 * mata kuliah → kosong (biar pengguna memilih). Nama dicocokkan tanpa beda huruf besar/kecil.
 */
export function pickCourse(subject: string | undefined, courses: string[], last: string | null): string {
  if (subject?.trim()) return subject;
  const find = (name: string) => courses.find((c) => c.toLowerCase() === name.trim().toLowerCase());
  return (last ? find(last) : undefined) ?? (courses.length === 1 ? courses[0] : "");
}

export function readLastCourse(): string | null {
  try {
    return localStorage.getItem(LAST_COURSE_KEY);
  } catch {
    return null;
  }
}

export function rememberCourse(name: string) {
  try {
    if (name.trim()) localStorage.setItem(LAST_COURSE_KEY, name.trim());
  } catch {}
}
