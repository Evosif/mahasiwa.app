import Link from "next/link";
import {
  ArrowRight, Brain, ChevronDown, ClipboardCheck, FileText, Flame, FolderOpen, Image as ImageIcon, Layers, PenLine,
  Presentation, Sparkles, Target, Type, Upload,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { Logo, LogoMark } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

const pains = [
  "“Materi numpuk, nggak tahu mulai dari mana.”",
  "“Besok ujian, slide dosennya 80 halaman.”",
  "“Tugas makalah, bingung nyusun kalimatnya.”",
  "“Disuruh presentasi, slide-nya belum ada.”",
];

const steps = [
  { icon: Upload, title: "Upload materi", desc: "PDF, Word, PowerPoint, foto catatan, atau tempel teks." },
  { icon: Sparkles, title: "AI merangkum", desc: "Poin penting, istilah kunci, flashcard, dan kuis dibuat otomatis." },
  { icon: Target, title: "Belajar & uji diri", desc: "Kerjakan kuis, review kartu, dan tanya AI Tutor kapan saja." },
];

const features = [
  { icon: FileText, title: "Ringkasan otomatis", desc: "Ratusan halaman jadi poin penting yang mudah dipahami, lengkap per bab." },
  { icon: ClipboardCheck, title: "Kuis & prediksi soal", desc: "Soal pilihan ganda dengan pembahasan, plus prediksi soal esai UTS/UAS." },
  { icon: Layers, title: "Flashcard pintar", desc: "Kartu hafalan dengan pengulangan berjarak — muncul tepat sebelum kamu lupa." },
  { icon: Brain, title: "AI Tutor 24/7", desc: "Tanya apa pun tentang materimu, dijelaskan bertahap sesuai gaya belajarmu." },
  { icon: ClipboardCheck, title: "Bantuan tugas", desc: "Dipandu langkah demi langkah, bukan dikasih contekan. Bisa periksa jawabanmu juga." },
  { icon: PenLine, title: "Cek tulisan", desc: "Makalah, esai, laporan — dinilai per aspek, ejaan & kalimat dikoreksi dan dijelaskan." },
  { icon: Presentation, title: "Pembuat presentasi", desc: "Dari topik atau materi jadi slide lengkap dengan catatan pembicara, unduh .pptx." },
  { icon: Sparkles, title: "Alat AI cepat", desc: "Parafrase, cek ejaan, terjemah, buat sitasi APA, dan ringkas teks dalam detik." },
];

const faqs = [
  { q: "Apa itu mahasiswa.app?", a: "Asisten belajar berbasis AI untuk mahasiswa semua jurusan. Upload materi kuliah, lalu dapatkan ringkasan, flashcard, kuis, dan AI tutor — plus alat bantu tugas, tulisan, dan presentasi." },
  { q: "Format file apa saja yang didukung?", a: "PDF, Word (DOCX), PowerPoint (PPTX), teks (TXT/MD), dan foto/scan (JPG, PNG) hingga 100 MB. Tulisan di foto dan PDF hasil scan juga bisa dibaca." },
  { q: "Apakah gratis?", a: "Ya, kamu bisa mendaftar dan memakai semua fitur tanpa kartu kredit." },
  { q: "Apakah ini termasuk curang?", a: "Tidak, selama dipakai untuk belajar. Bantuan tugas sengaja dirancang memandu langkah demi langkah, bukan memberi jawaban jadi. Tetap tulis tugasmu dengan kata-katamu sendiri dan cantumkan sumber." },
  { q: "Berapa lama proses ringkasan?", a: "Biasanya 20 detik sampai 1–2 menit tergantung panjang materi. Kuis, flashcard, dan alat cepat umumnya selesai dalam beberapa detik." },
  { q: "Apakah data saya aman?", a: "Materimu hanya bisa diakses oleh akunmu sendiri dan tidak dibagikan ke pengguna lain." },
];

export default async function Home() {
  const session = await getSession();
  const cta = session ? "/dashboard" : "/register";

  return (
    <div className="min-h-screen bg-card">
      <div className="bg-primary px-4 py-2 text-center text-sm font-medium text-on-primary">
        Gratis untuk semua mahasiswa — ringkasan, kuis, flashcard & AI tutor dalam satu tempat ✨
      </div>

      <header className="sticky top-0 z-30 border-b border-line bg-card/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Logo />
          <nav className="hidden items-center gap-8 text-[15px] text-muted md:flex">
            <a href="#cara-kerja" className="hover:text-ink">Cara Kerja</a>
            <a href="#fitur" className="hover:text-ink">Fitur</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle compact className="rounded-full p-2.5 text-muted hover:bg-raised hover:text-ink" />
            <Link href={session ? "/dashboard" : "/login"} className="btn-3d rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary">
              {session ? "Dashboard" : "Masuk"}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-4xl px-5 pb-12 pt-16 text-center sm:pt-24">
        <h1 className="text-[40px] font-bold leading-[1.1] sm:text-6xl">
          Materi Numpuk? Deadline Mepet?
          <br />
          Beresin Kuliahmu <span className="text-primary">Lebih Cepat</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Ratusan halaman jadi poin penting, flashcard, dan latihan soal — dalam hitungan detik. Plus bantuan tugas, cek tulisan, dan
          pembuat presentasi. Untuk semua jurusan.
        </p>
        <Link href={cta} className="btn-3d mt-9 inline-flex items-center gap-2 rounded-2xl bg-primary px-8 py-4 text-lg font-semibold text-on-primary transition hover:brightness-105">
          Mulai Belajar — Gratis <ArrowRight className="size-5" />
        </Link>
        <p className="mt-4 text-sm text-muted">Cukup email & kata sandi. Tanpa kartu kredit.</p>
      </section>

      {/* Pratinjau aplikasi */}
      <section className="mx-auto max-w-5xl px-5">
        <div className="rounded-[28px] bg-gradient-to-br from-amber-300 via-orange-500 to-orange-600 p-3 shadow-2xl shadow-orange-500/20 sm:p-6">
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-[#0d1117] text-left text-[#f2f4f7]">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
              <span className="size-3 rounded-full bg-[#ff5f57]" />
              <span className="size-3 rounded-full bg-[#febc2e]" />
              <span className="size-3 rounded-full bg-[#28c840]" />
              <span className="ml-3 rounded-md bg-white/5 px-3 py-1 text-xs text-white/50">mahasiswa.app/dashboard</span>
            </div>
            <div className="grid sm:grid-cols-[180px_1fr]">
              <div className="hidden space-y-1 border-r border-white/10 p-4 text-sm sm:block">
                <div className="mb-4 flex items-center gap-2 font-bold">
                  <LogoMark className="size-6" /> mahasiswa.app
                </div>
                {["Dashboard", "Materi", "Review Kartu", "AI Tutor", "Bantuan Tugas"].map((x, i) => (
                  <div key={x} className={`rounded-lg px-3 py-2 ${i === 0 ? "bg-[#2a1a0e] font-semibold text-[#ff7a1a]" : "text-white/55"}`}>
                    {x}
                  </div>
                ))}
              </div>
              <div className="p-5 sm:p-7">
                <p className="text-2xl font-bold">Selamat Malam, Rina!</p>
                <p className="text-sm text-white/55">Siap belajar hari ini?</p>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    { l: "MATERI", v: "12", c: "#ff7a1a", i: BookIcon },
                    { l: "STREAK", v: "7 hari", c: "#fbbf24", i: Flame },
                    { l: "KARTU", v: "24", c: "#34d399", i: Layers },
                  ].map((s) => (
                    <div key={s.l} className="flex items-center gap-3 rounded-xl border border-white/10 p-3">
                      <s.i className="size-5 shrink-0" style={{ color: s.c }} />
                      <div>
                        <p className="text-[10px] font-semibold tracking-wider text-white/50">{s.l}</p>
                        <p className="font-bold">{s.v}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-white/10 p-4">
                  <p className="text-[10px] font-semibold tracking-wider text-white/50">DOKUMEN · PENGANTAR EKONOMI</p>
                  <p className="mt-1 font-bold">Bab 4 — Elastisitas Permintaan dan Penawaran</p>
                  <p className="mt-1 text-sm text-white/55">Elastisitas mengukur seberapa besar perubahan jumlah diminta ketika harga berubah…</p>
                  <div className="mt-3 flex gap-2 text-xs">
                    {["Ringkasan", "Flashcard", "Kuis", "AI Tutor"].map((t, i) => (
                      <span key={t} className={`rounded-full px-3 py-1 ${i === 0 ? "bg-[#ff7a1a] text-white" : "bg-white/5 text-white/60"}`}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Masalah */}
      <section className="mx-auto max-w-4xl px-5 py-24 text-center">
        <h2 className="text-3xl font-bold">Kamu nggak sendirian</h2>
        <p className="mt-2 text-muted">Banyak mahasiswa ngerasain hal yang sama. Wajar banget.</p>
        <div className="mt-10 grid gap-4 text-left sm:grid-cols-2">
          {pains.map((p) => (
            <div key={p} className="flex items-center gap-3 rounded-2xl border border-line bg-paper px-5 py-4 text-muted">
              <span className="size-2 shrink-0 rounded-full bg-primary" /> {p}
            </div>
          ))}
        </div>
      </section>

      {/* Cara kerja */}
      <section id="cara-kerja" className="scroll-mt-20 bg-paper py-24">
        <div className="mx-auto max-w-5xl px-5 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Cara kerja</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Tiga langkah, langsung belajar</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-line bg-card p-7">
                <div className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
                  <s.icon className="size-6" />
                </div>
                <p className="mt-5 text-sm font-semibold text-primary">Langkah {i + 1}</p>
                <h3 className="mt-1 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-muted">{s.desc}</p>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-3">
            {[
              { icon: FolderOpen, t: "Dokumen", d: "PDF, Word, PPT" },
              { icon: ImageIcon, t: "Foto & Scan", d: "JPG, PNG, catatan tulisan" },
              { icon: Type, t: "Teks", d: "Tempel langsung" },
            ].map((f) => (
              <div key={f.t} className="flex flex-col items-center rounded-2xl border border-line bg-card p-5">
                <f.icon className="size-6 text-primary" />
                <p className="mt-2 font-semibold">{f.t}</p>
                <p className="text-sm text-muted">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Fitur</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Semua yang kamu butuhkan untuk kuliah</h2>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-line bg-card p-6 transition hover:border-primary/50 hover:shadow-lg hover:shadow-black/5">
              <div className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 px-5 pb-24">
        <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-card p-6 sm:p-10">
          <h2 className="text-center text-3xl font-bold">Pertanyaan Umum</h2>
          <p className="mt-2 text-center text-muted">Hal-hal yang sering ditanyakan pengguna baru.</p>
          <div className="mt-8 space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-xl border border-line bg-paper px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24">
        <div className="mx-auto max-w-4xl rounded-3xl border-2 border-primary/60 bg-primary-soft/60 px-6 py-14 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Siap Kuliah Lebih Ringan?</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">Mulai gratis sekarang. Upload materi pertamamu dan lihat hasilnya dalam hitungan detik.</p>
          <Link href={cta} className="btn-3d mt-8 inline-flex items-center gap-2 rounded-2xl bg-primary px-8 py-4 text-lg font-semibold text-on-primary transition hover:brightness-105">
            Mulai Gratis Sekarang <ArrowRight className="size-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted">
          <Logo className="text-base text-ink" />
          <p>© {new Date().getFullYear()} mahasiswa.app — pakai AI sebagai tutor, bukan joki.</p>
        </div>
      </footer>
    </div>
  );
}

function BookIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <FileText className={className} style={style} />;
}
