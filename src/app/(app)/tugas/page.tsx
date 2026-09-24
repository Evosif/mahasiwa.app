import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";
import { Badge, Card, PageHeader } from "@/components/ui";
import { ChatThread } from "@/models/ChatThread";
import { NewTugasForm } from "./NewTugasForm";

export const metadata = { title: "Bantuan Tugas" };

export default async function TugasPage() {
  const user = await requireUser();
  const threads = await ChatThread.find({ userId: user._id, kind: "tugas" })
    .sort({ updatedAt: -1 })
    .limit(30)
    .select("title mode updatedAt")
    .lean();

  return (
    <>
      <PageHeader
        title="Bantuan Tugas"
        description="Tempel atau upload soal tugas. AI akan memandu langkah pengerjaan supaya kamu benar-benar paham."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <NewTugasForm />
        <Card>
          <h2 className="mb-3 font-bold">Riwayat tugas</h2>
          {threads.length === 0 ? (
            <p className="text-sm text-muted">Belum ada.</p>
          ) : (
            <ul className="space-y-1">
              {threads.map((t) => (
                <li key={String(t._id)}>
                  <Link href={`/tugas/${t._id}`} className="block rounded-lg px-2 py-2 hover:bg-raised">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <Badge className="capitalize">{t.mode}</Badge> {timeAgo(t.updatedAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
