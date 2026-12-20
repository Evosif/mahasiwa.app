import localFont from "next/font/local";
import { cn } from "@/lib/utils";

// Judul poster Kenalan memakai huruf judul landing (Rubik 800 kapital), dimuat dari file lokal seperti di landing.
const posterFont = localFont({
  src: [{ path: "../fonts/rubik-variable.woff2", weight: "400 900", style: "normal" }],
  variable: "--font-landing-face",
  display: "swap",
});

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <div className={cn("landing-type", posterFont.variable)}>{children}</div>;
}
