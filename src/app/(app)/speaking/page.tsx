import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { SPEAKING_MODES } from "@/lib/english";
import { PageHeader } from "@/components/ui";
import { Speaking } from "@/models/EnglishLab";
import { Recorder } from "./Recorder";

export const metadata = { title: "Speaking Practice" };

export default async function SpeakingPage() {
  const user = await requireUser();
  const history = await Speaking.find({ userId: user._id }).sort({ createdAt: -1 }).limit(20).select("mode question duration feedback.band createdAt").lean();

  return (
    <>
      <PageHeader
        title="Speaking Inggris"
        description="Pilih jenis latihan, dengarkan soalnya, lalu jawab dengan suara. AI menilai fluency, grammar, vocabulary, dan coherence dari transkripmu."
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <Recorder modes={SPEAKING_MODES.map((m) => ({ key: m.key, label: m.label, desc: m.desc }))} />
        <div>
          <h2 className="mb-3 text-lg font-semibold">Riwayat</h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted">Latihan yang sudah dinilai muncul di sini.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((h) => (
                <li key={String(h._id)}>
                  <Link href={`/speaking/${h._id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 hover:border-primary/50">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-lg font-semibold text-primary">
                      {h.feedback?.band ?? "–"}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{h.question}</span>
                      <span className="text-xs text-muted">
                        {SPEAKING_MODES.find((m) => m.key === h.mode)?.label} · {Math.round(h.duration ?? 0)} dtk · {formatDate(h.createdAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
