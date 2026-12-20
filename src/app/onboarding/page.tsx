import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, requireUser } from "@/lib/auth";
import { googleEnabled } from "@/lib/google-auth";
import { googleErrorMessage } from "@/lib/google-errors";
import { safeNext } from "@/lib/safe-next";
import { EMPTY_ANSWERS } from "@/lib/onboarding-draft";
import { Onboarding } from "./Onboarding";

export const metadata: Metadata = {
  title: "Kenalan dulu yuk",
  description: "Isi kenalan singkat supaya catatan, kuis, dan flashcard dibuat sesuai jurusan dan cara belajarmu.",
  alternates: { canonical: "/onboarding" },
  // Layar alat dari tautan Instagram, bukan konten penunjuk pencarian; jangan blokir di robots.txt
  // (lihat src/app/robots.ts) supaya noindex ini yang dibaca Google.
  robots: { index: false, follow: true },
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ edit?: string; next?: string; error?: string; debug?: string }> }) {
  const params = await searchParams;
  const edit = params.edit === "1";
  const next = safeNext(params.next) ?? undefined;

  // DEBUG SEMENTARA: /onboarding?debug=1 selalu menampilkan alur Kenalan (versi tamu) walau sudah login & onboarded,
  // untuk meninjau tampilan. Hapus blok ini bila tidak dipakai lagi.
  const debug = params.debug === "1" || params.debug === "true";

  // Tamu (mis. dari tautan Instagram): kenalan dulu tanpa akun, akunnya dibuat di layar terakhir.
  if (debug || !(await getSession())) {
    if (edit) redirect(`/login?next=${encodeURIComponent("/onboarding?edit=1")}`);
    return <Onboarding guest edit={false} next={next} initial={EMPTY_ANSWERS} google={googleEnabled()} notice={googleErrorMessage(params.error)} />;
  }

  const user = await requireUser();
  if (user.onboarded && !edit) redirect(next ?? "/dashboard");
  const p = user.preferences;
  return (
    <Onboarding
      edit={edit}
      next={next}
      initial={{
        name: user.onboarded ? user.name : "",
        university: user.university ?? "",
        universityCode: user.universityCode ?? "",
        level: p?.level ?? "",
        semester: p?.semester ?? "",
        program: p?.program ?? "",
        field: p?.field ?? "",
        goals: p?.goals ?? [],
        dailyMinutes: p?.dailyMinutes ?? 0,
        studyTime: p?.studyTime ?? "",
        styles: p?.styles ?? [],
        tone: p?.tone ?? "",
        examTypes: p?.examTypes ?? [],
        struggles: p?.struggles ?? [],
        interests: p?.interests ?? [],
      }}
    />
  );
}
