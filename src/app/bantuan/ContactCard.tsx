import Link from "next/link";
import { Mail } from "lucide-react";

/** "Masih butuh bantuan?" di akhir beranda & artikel, tanpa kotak. Email dari CONTACT_EMAIL; tanpa itu arahkan ke Laporkan kesalahan. */
export function ContactCard() {
  const email = process.env.CONTACT_EMAIL?.trim();
  const button = "btn-3d inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-bold text-on-primary transition hover:brightness-105";
  return (
    <section id="kontak" className="mx-auto mt-16 max-w-5xl scroll-mt-28 px-4 sm:mt-20 sm:px-6">
      <div className="flex flex-col gap-5 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <div className="max-w-xl">
          <h2 className="text-xl font-bold sm:text-2xl">Masih butuh bantuan?</h2>
          <p className="mt-1.5 leading-relaxed text-muted">
            {email ? (
              <>Ceritakan kendalamu ke <b className="break-all text-ink">{email}</b>. Sertakan tangkapan layar dan nama materinya bila ada.</>
            ) : (
              <>Menemukan catatan atau soal yang keliru? Pakai <b className="text-ink">Laporkan kesalahan</b> di akhir catatan bab.</>
            )}
          </p>
        </div>
        {email ? (
          <a href={`mailto:${email}`} className={button}>
            <Mail className="size-4" /> Kirim email
          </a>
        ) : (
          <Link href="/bantuan/catatan-keliru" className={button}>
            Cara melapor
          </Link>
        )}
      </div>
    </section>
  );
}
