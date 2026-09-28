import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { duelView, people, settleDuels } from "@/lib/duel";
import { track } from "@/lib/track";
import { Duel, type DuelDoc } from "@/models/Duel";
import { Material } from "@/models/Material";
import { DuelRoom } from "./DuelRoom";

export const metadata = { title: "Duel 1vs1" };
export const dynamic = "force-dynamic";

export default async function DuelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  await settleDuels();
  const d = await Duel.findById(id).lean();
  if (!d) notFound();
  const meId = String(user._id);
  const owner = !!(await Material.exists({ _id: d.materialId, userId: user._id }));
  const self = (await people([user._id])).get(meId) ?? { id: meId, name: user.name, avatarAt: 0, campus: null };
  track(user._id, "buka:duel");
  return <DuelRoom key={id} initial={await duelView(d as DuelDoc, meId, owner)} meId={meId} self={self} />;
}
