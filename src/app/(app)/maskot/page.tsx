import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { MahaFlat } from "@/components/MahaFlat";
import { AVATAR_PLACEHOLDER, AVATAR_PLACEHOLDER_BODY, AVATAR_PLACEHOLDER_FACE, AVATAR_PLACEHOLDER_SQUISH } from "@/components/Avatar";
import { RigDemo } from "./RigDemo";

export const metadata = { title: "Maskot", robots: { index: false } };

const SIZES = [160, 96, 64, 40];
const AVATAR_SIZES = [112, 64, 40, 28];
const POSES = [
  { pose: "wave", label: "Dashboard · menyapa" },
  { pose: "folder", label: "Mata Kuliah · map" },
  { pose: "exam", label: "Ujian · lembar ujian" },
  { pose: "podium", label: "Leaderboard · podium" },
  { pose: "flame", label: "Streak · menjaga api" },
  { pose: "profile", label: "Profil · berpose di depan kamera" },
  { pose: "painting", label: "Lukis (cadangan) · easel" },
] as const;

/** Pratinjau maskot Maha v7 seluruh badan (tidak ada di menu; untuk meninjau desain maskot). */
export default async function MaskotPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Maskot Maha" description="Maha seluruh badan: pose tiap halaman, animasi masuk, dan ukuran." />

      <div className="stagger grid gap-5 sm:grid-cols-2">
        <section className="flex flex-col items-center rounded-3xl border-2 border-line bg-card px-6 pb-6 pt-8">
          {/* Kaki kecil tegak (revisi 2026-12-19) baru diuji di dua pratinjau ini; pose & animasi lain masih kaki lama */}
          <MahaFlat title="Maha" legs="short" className="w-[240px] max-w-full sm:w-[280px]" />
          <p className="mt-4 text-sm text-muted">Di atas kartu</p>
        </section>
        <section className="flex flex-col items-center rounded-3xl bg-primary px-6 pb-6 pt-8 text-on-primary">
          <MahaFlat legs="short" className="w-[240px] max-w-full sm:w-[280px]" />
          <p className="mt-4 text-sm text-white/90">Di atas pita jingga</p>
        </section>
      </div>

      <section className="fade-up mt-5 rounded-3xl border-2 border-line bg-card p-6" style={{ animationDelay: "80ms" }}>
        <h2 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-wide text-muted">Pose per halaman</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {POSES.map((p) => (
            <figure key={p.pose} className="flex flex-col items-center gap-2">
              <MahaFlat pose={p.pose} className="w-full max-w-[200px]" />
              <figcaption className="text-center text-sm text-muted">{p.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="fade-up mt-5 rounded-3xl border-2 border-line bg-card p-6" style={{ animationDelay: "100ms" }}>
        <h2 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-wide text-muted">Animasi masuk</h2>
        <RigDemo />
      </section>

      <section className="fade-up mt-5 rounded-3xl border-2 border-line bg-card p-6" style={{ animationDelay: "120ms" }}>
        <h2 className="font-sans text-[13px] font-semibold uppercase tracking-wide text-muted">Ukuran</h2>
        <div className="mt-5 flex flex-wrap items-end gap-8">
          {SIZES.map((s) => (
            <figure key={s} className="flex flex-col items-center gap-2">
              <MahaFlat className="shrink-0" style={{ width: s }} />
              <figcaption className="tabular text-xs text-muted">{s}px</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Avatar placeholder (dipakai di TopBar, Leaderboard, Profil, admin): Maha close-up terhimpit di bulatan putih */}
      <section className="fade-up mt-5 rounded-3xl border-2 border-line bg-card p-6" style={{ animationDelay: "140ms" }}>
        <h2 className="font-sans text-[13px] font-semibold uppercase tracking-wide text-muted">Avatar placeholder</h2>
        <p className="mt-2 text-sm text-muted">
          Pengganti foto profil bila belum memasang foto: <strong>kepala Maha tegak</strong> (mata, senyum, telinga, topi;
          tanpa lengan/perut/kaki dan tanpa kemiringan) terhimpit di bulatan putih, gambar prerendered dari{" "}
          <code className="rounded bg-raised px-1">scripts/build-avatar.tsx</code>.
        </p>
        <div className="mt-5 flex flex-wrap items-end gap-8">
          {AVATAR_SIZES.map((s) => (
            <figure key={s} className="flex flex-col items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={AVATAR_PLACEHOLDER} alt="" className="shrink-0 rounded-full bg-white" style={{ width: s, height: s }} />
              <figcaption className="tabular text-xs text-muted">{s}px</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-6">
          <figure className="flex items-center gap-3 rounded-2xl bg-primary px-4 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={AVATAR_PLACEHOLDER} alt="" className="size-16 shrink-0 rounded-full bg-white ring-4 ring-white/30" />
            <figcaption className="text-xs font-semibold text-white">Di atas pita jingga</figcaption>
          </figure>
          <figure className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 ring-2 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={AVATAR_PLACEHOLDER} alt="" className="size-10 shrink-0 rounded-full bg-white" />
            <figcaption className="text-xs font-semibold text-muted">Di kartu (TopBar)</figcaption>
          </figure>
        </div>
        {/* Varian baru "terhimpit di dalam lingkaran" (referensi pemilik: karakter meringkuk terjepit di kotak) */}
        <div className="mt-5 border-t-2 border-line pt-5">
          <p className="text-sm font-semibold">Varian &ldquo;terhimpit&rdquo;</p>
          <p className="mt-0.5 text-sm text-muted">Maha besar, miring, dan sedikit penyet: topi tertekan dinding atas, tangan & kaki menekan dinding bulatan.</p>
          <div className="mt-4 flex flex-wrap items-end gap-6">
            {AVATAR_SIZES.map((s) => (
              <figure key={s} className="flex flex-col items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={AVATAR_PLACEHOLDER_SQUISH} alt="" className="shrink-0 rounded-full bg-white" style={{ width: s, height: s }} />
                <figcaption className="tabular text-xs text-muted">{s}px</figcaption>
              </figure>
            ))}
            <figure className="flex items-center gap-3 rounded-2xl bg-primary px-4 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={AVATAR_PLACEHOLDER_SQUISH} alt="" className="size-16 shrink-0 rounded-full bg-white" />
              <figcaption className="text-xs font-semibold text-white">Di atas pita jingga</figcaption>
            </figure>
          </div>
        </div>
        {/* Varian lama yang disimpan (tidak dipakai halaman): close-up wajah miring & badan penuh diagonal */}
        <div className="mt-5 flex flex-wrap items-end gap-6 border-t-2 border-line pt-5">
          <figure className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={AVATAR_PLACEHOLDER_FACE} alt="" className="size-20 shrink-0 rounded-full bg-white" />
            <figcaption className="text-center text-xs text-muted">Varian lama (disimpan) · wajah close-up miring</figcaption>
          </figure>
          <figure className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={AVATAR_PLACEHOLDER_BODY} alt="" className="size-20 shrink-0 rounded-full bg-white" />
            <figcaption className="text-center text-xs text-muted">Varian lama (disimpan) · badan penuh diagonal</figcaption>
          </figure>
          <figure className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={AVATAR_PLACEHOLDER} alt="" className="size-10 shrink-0 rounded-full bg-white" />
            <figcaption className="tabular text-center text-xs text-muted">Varian utama 40px</figcaption>
          </figure>
        </div>
      </section>
    </>
  );
}
