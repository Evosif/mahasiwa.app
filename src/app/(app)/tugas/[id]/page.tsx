import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { Badge, Card } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ChatBox } from "@/components/ChatBox";
import { ChatThread } from "@/models/ChatThread";
import { ModeSwitcher } from "./ModeSwitcher";

export const metadata = { title: "Bantuan Tugas" };

export default async function TugasDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const t = await ChatThread.findOne({ _id: id, userId: user._id, kind: "tugas" }).lean();
  if (!t) notFound();

  return (
    <>
      <Link href="/tugas" className="mb-3 inline-block text-sm font-semibold text-primary">← Semua tugas</Link>
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-bold">Soal</h2>
              <Badge className="capitalize">{t.mode}</Badge>
            </div>
            <div className="max-h-[50vh] overflow-y-auto">
              <Markdown className="prose-sm">{t.problem ?? ""}</Markdown>
            </div>
          </Card>
          <ModeSwitcher />
        </div>
        <ChatBox
          kind="tugas"
          threadId={id}
          initialMessages={t.messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content ?? "" }))}
          className="h-[78vh]"
          placeholder="Tulis langkahmu, pertanyaan lanjutan, atau jawabanmu…"
        />
      </div>
    </>
  );
}
