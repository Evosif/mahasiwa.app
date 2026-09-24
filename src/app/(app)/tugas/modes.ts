import { CheckCheck, Compass, GraduationCap } from "lucide-react";

export const TUGAS_MODES = [
  { key: "pemandu", label: "Pemandu", icon: Compass, desc: "Dipandu langkah demi langkah dengan petunjuk — kamu yang mengerjakan." },
  { key: "penjelasan", label: "Penjelasan lengkap", icon: GraduationCap, desc: "Pembahasan lengkap beserta alasan tiap langkah + soal latihan serupa." },
  { key: "periksa", label: "Periksa jawabanku", icon: CheckCheck, desc: "Kirim jawabanmu, AI menilai, menunjukkan kesalahan, dan memberi saran." },
] as const;
