import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Onboarding } from "./Onboarding";

export const metadata = { title: "Kenalan dulu yuk" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ edit?: string; next?: string }> }) {
  const user = await requireUser();
  const params = await searchParams;
  const edit = params.edit === "1";
  const next = params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : undefined;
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
