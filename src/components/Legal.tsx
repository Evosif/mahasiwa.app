/** Potongan tampilan halaman hukum: judul, tanggal berlaku, dan bagian bernomor yang mudah dibaca. */
export function LegalHeader({ title, updated, children }: { title: string; updated: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 border-b-2 border-line pb-6">
      <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
      <p className="mt-1.5 text-sm text-muted">Berlaku sejak {updated}</p>
      {children && <div className="mt-4 leading-relaxed text-ink/90">{children}</div>}
    </div>
  );
}

export function LegalSection({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8 scroll-mt-24" id={`bagian-${n}`}>
      <h2 className="mb-3 text-lg font-bold">
        <span className="text-primary">{n}.</span> {title}
      </h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-ink/90 [&_b]:text-ink [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">{children}</div>
    </section>
  );
}

/** Alamat kontak dari CONTACT_EMAIL; tanpa itu, arahkan ke pesan di aplikasi. */
export function contactText() {
  const email = process.env.CONTACT_EMAIL?.trim();
  return email ? (
    <>
      email ke{" "}
      <a href={`mailto:${email}`} className="font-semibold text-primary hover:underline">
        {email}
      </a>
    </>
  ) : (
    <>fitur &ldquo;Laporkan kesalahan&rdquo; di aplikasi</>
  );
}
