import { Types } from "mongoose";
import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { splitChapters } from "@/lib/chapters";
import { TutorChat } from "./TutorChat";
import { ChatThread } from "@/models/ChatThread";

export const metadata = { title: "Chat" };

export default async function MaterialTutorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tanya?: string }> }) {
  const { id } = await params;
  const { tanya } = await searchParams;
  const { user, m } = await loadMaterial(id);
  const now = new Date().getTime();
  track(user._id, "buka:chat");
  const threads = await ChatThread.aggregate<{ _id: Types.ObjectId; title?: string; updatedAt: Date; count: number }>([
    { $match: { materialId: new Types.ObjectId(id), userId: user._id, kind: "tutor" } },
    { $sort: { updatedAt: -1 } },
    { $limit: 50 },
    { $project: { title: 1, updatedAt: 1, count: { $size: { $ifNull: ["$messages", []] } } } },
  ]);

  return (
    <TutorChat
      id={id}
      now={now}
      chapters={splitChapters(m.summary).chapters.map((c) => c.title)}
      initialQuestion={typeof tanya === "string" && tanya.trim() ? tanya.trim().slice(0, 1500) : undefined}
      threads={threads.map((t) => ({ id: String(t._id), title: t.title ?? "", count: t.count, updatedAt: new Date(t.updatedAt).toISOString() }))}
    />
  );
}
