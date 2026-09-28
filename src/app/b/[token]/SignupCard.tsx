import Link from "next/link";
import { Sparkles } from "lucide-react";

/** Ajakan mencoba untuk pembaca yang belum punya akun. */
export function SignupCard() {
  return (
    <div className="mt-12 flex flex-col items-start gap-4 rounded-3xl border-2 border-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <p className="flex items-center gap-2 font-bold">
          <Sparkles className="size-[18px] text-primary" /> Buat catatan seperti ini dari materimu
        </p>
        <p className="mt-1 text-sm text-muted">Unggah PDF, slide, atau foto; AI menyusun bab, flashcard, kuis, dan prediksi soal.</p>
      </div>
      <Link href="/register" className="btn-3d shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary">
        Coba gratis
      </Link>
    </div>
  );
}
