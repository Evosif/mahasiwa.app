import { LandingNav } from "@/components/landing/LandingNav";

const NAV = [
  { href: "/bantuan#memulai", label: "Memulai" },
  { href: "/bantuan#materi", label: "Materi" },
  { href: "/bantuan#latihan", label: "Latihan" },
  { href: "/bantuan#akun", label: "Akun" },
];

/**
 * Kepala Pusat Bantuan = header landing page (LandingNav: bilah selebar layar yang menipis saat digulir ke bawah),
 * hanya tautannya kategori bantuan, ada tombol tema, dan latarnya `bg-paper` seperti halaman bantuan. Sengaja satu
 * komponen supaya keduanya selalu sama.
 */
export function HelpHeader({ signedIn }: { signedIn: boolean }) {
  return <LandingNav signedIn={signedIn} links={NAV} label="Kategori bantuan" home={signedIn ? "/dashboard" : "/"} theme surface="bg-paper" />;
}
