import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { isTheme } from "@/lib/themes";
import { Presentation } from "@/models/Presentation";
import { SlideEditor } from "./SlideEditor";

export const metadata = { title: "Presentasi" };

export default async function PresentationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const p = await Presentation.findOne({ _id: id, userId: user._id }).lean();
  if (!p) notFound();
  return (
    <SlideEditor
      id={id}
      initial={{
        title: p.title ?? "",
        theme: isTheme(p.theme) ? p.theme : "biru",
        slides: p.slides.map((s) => ({ title: s.title ?? "", bullets: s.bullets, notes: s.notes ?? "" })),
      }}
    />
  );
}
