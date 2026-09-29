import { AuthCard } from "@/components/AuthCard";
import { ForgotForm } from "./ForgotForm";

export const metadata = { title: "Lupa kata sandi" };

export default function ForgotPage() {
  return (
    <AuthCard title="Lupa kata sandi?" desc="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.">
      <ForgotForm />
    </AuthCard>
  );
}
