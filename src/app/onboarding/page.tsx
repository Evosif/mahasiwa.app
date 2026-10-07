import { redirect } from "next/navigation";
import { getSession, requireUser } from "@/lib/auth";
import { googleEnabled } from "@/lib/google-auth";
import { googleErrorMessage } from "@/lib/google-errors";
import { EMPTY_ANSWERS } from "@/lib/onboarding-draft";
import { Onboarding } from "./Onboarding";

export const metadata = {
  title: "Kenalan dulu yuk",
  description: "Isi kenalan singkat supaya catatan, kuis, dan flashcard dibuat sesuai jurusan dan cara belajarmu.",
  alternates: { canonical: "/onboarding" },
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ edit?: string; next?: string; error?: string }> }) {
  const params = await searchParams;
  const edit = params.edit === "1";
  const next = params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : undefined;

  // Tamu (mis. dari tautan Instagram): kenalan dulu tanpa akun, akunnya dibuat di layar terakhir.
  if (!(await getSession())) {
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
