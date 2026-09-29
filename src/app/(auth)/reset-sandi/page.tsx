import { Suspense } from "react";
import { AuthCard } from "@/components/AuthCard";
import { ResetForm } from "./ResetForm";

export const metadata = { title: "Buat kata sandi baru" };

export default function ResetPage() {
  return (
    <AuthCard title="Buat kata sandi baru" desc="Minimal 8 karakter. Setelah disimpan, kamu langsung masuk dan perangkat lain ikut keluar.">
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthCard>
  );
}
