import { LandingNav } from "@/components/landing/LandingNav";

const NAV = [
  { href: "/bantuan#memulai", label: "Memulai" },
  { href: "/bantuan#materi", label: "Materi" },
  { href: "/bantuan#latihan", label: "Latihan" },
  { href: "/bantuan#akun", label: "Akun" },
];

/**
 * Kepala Pusat Bantuan = header landing page (LandingNav: bilah transparan di puncak, kapsul kaca saat digulir), hanya
 * tautannya kategori bantuan dan ada tombol tema. Sengaja satu komponen: header buatan sendiri yang lama "ngebug"
 * (margin kapsul bocor ke header sticky dan blur dipasang di elemen yang ukurannya ditransisikan).
 */
export function HelpHeader({ signedIn }: { signedIn: boolean }) {
  return <LandingNav signedIn={signedIn} links={NAV} label="Kategori bantuan" home={signedIn ? "/dashboard" : "/"} theme />;
}
