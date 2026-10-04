import { Suspense } from "react";
import { connection } from "next/server";
import { AuthForm } from "@/components/AuthForm";
import { googleEnabled } from "@/lib/google-auth";

export const metadata = {
  title: "Masuk",
  description: "Masuk ke akun mahasiswa.app untuk melanjutkan belajar dari materi kuliahmu.",
  alternates: { canonical: "/login" },
};

export default async function LoginPage() {
  await connection(); // env Google dibaca saat permintaan, bukan dibekukan saat build
  return (
    <Suspense>
      <AuthForm mode="login" google={googleEnabled()} />
    </Suspense>
  );
}
