import type { Metadata } from "next";
import { Poppins, Quicksand } from "next/font/google";
import "./globals.css";

// Poppins untuk teks, Quicksand (bulat) untuk judul — mirip pelajarin.ai
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const quicksand = Quicksand({ variable: "--font-quicksand", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "mahasiswa.app — ringkas materi, latihan soal, kuliah lebih ringan", template: "%s · mahasiswa.app" },
  description:
    "Upload materi kuliah dan dapatkan ringkasan, flashcard, kuis, dan AI tutor dalam hitungan detik. Plus bantuan tugas, cek tulisan, dan pembuat presentasi untuk semua jurusan.",
};

// Pasang tema sebelum halaman tampil agar tidak berkedip.
const themeScript = `try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;document.documentElement.dataset.sidebar=localStorage.getItem("sidebar")||"pinned"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${poppins.variable} ${quicksand.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
