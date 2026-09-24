import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Onboarding } from "./Onboarding";

export const metadata = { title: "Kenalan dulu yuk" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser();
  const edit = (await searchParams).edit === "1";
  if (user.onboarded && !edit) redirect("/dashboard");
  const p = user.preferences;
  return (
    <Onboarding
      edit={edit}
      initial={{
        name: user.onboarded ? user.name : "",
        university: user.university ?? "",
        level: p?.level ?? "",
        field: p?.field ?? "",
        goals: p?.goals ?? [],
        dailyMinutes: p?.dailyMinutes ?? 0,
        studyTime: p?.studyTime ?? "",
        styles: p?.styles ?? [],
        tone: p?.tone ?? "",
      }}
    />
  );
}
