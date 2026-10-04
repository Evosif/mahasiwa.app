import { Suspense } from "react";
import { connection } from "next/server";
import { AuthForm } from "@/components/AuthForm";
import { googleEnabled } from "@/lib/google-auth";

export const metadata = {
  title: "Daftar Gratis",
  description: "Buat akun mahasiswa.app gratis, lalu ubah materi kuliahmu jadi ringkasan, kuis, flashcard, dan prediksi soal ujian.",
  alternates: { canonical: "/register" },
};

export default async function RegisterPage() {
  await connection(); // env Google dibaca saat permintaan, bukan dibekukan saat build
  return (
    <Suspense>
      <AuthForm mode="register" google={googleEnabled()} />
    </Suspense>
  );
}
