import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ACTION_LABEL } from "@/lib/moderation";
import { cn, formatNumber, timeAgo } from "@/lib/utils";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { AdminLog } from "@/models/AdminLog";
import { AdminHeader, Empty, Pager, Section, Segmented } from "../ui";

export const metadata = { title: "Admin · Log" };
export const dynamic = "force-dynamic";

const PER_PAGE = 30;
const FILTERS = {
  semua: { label: "Semua", actions: null },
  akun: { label: "Akun", actions: ["blokir", "buka-blokir", "paksa-keluar", "sembunyikan", "tampilkan", "catatan", "tandai-uji", "hapus-uji"] },
  laporan: { label: "Laporan", actions: ["laporan-selesai", "laporan-buka"] },
  lainnya: { label: "Lainnya", actions: ["bank-soal", "ekspor"] },
} as const;
type Filter = keyof typeof FILTERS;

/** Riwayat semua tindakan admin: siapa melakukan apa, pada akun siapa, kapan. */
export default async function AdminLogPage({ searchParams }: { searchParams: Promise<{ jenis?: string; hal?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const kind: Filter = params.jenis && params.jenis in FILTERS ? (params.jenis as Filter) : "semua";
  const actions = FILTERS[kind].actions;
  const filter = actions ? { action: { $in: [...actions] } } : {};
  const url = (p: { jenis?: Filter; hal?: number }) => {
    const q = new URLSearchParams();
    const j = p.jenis ?? kind;
    if (j !== "semua") q.set("jenis", j);
    if (p.hal && p.hal > 1) q.set("hal", String(p.hal));
    return "/admin/log" + (q.size ? "?" + q.toString() : "");
  };

  const total = await AdminLog.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.hal)) || 1));
  const logs = await AdminLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).lean();
  const people = new Map(
    (await User.find({ _id: { $in: [...logs.map((l) => l.adminId), ...logs.map((l) => l.targetId).filter(Boolean)] } }).select("name avatarAt").lean()).map((u) => [String(u._id), u]),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <AdminHeader title="Log Admin" desc="Semua tindakan admin tercatat di sini supaya bisa ditelusuri." />
      <Segmented label="Jenis tindakan" current={kind} items={(Object.keys(FILTERS) as Filter[]).map((k) => ({ key: k, label: FILTERS[k].label, href: url({ jenis: k, hal: 1 }) }))} />
      <Section id="log" title="Riwayat" desc={`${formatNumber(total)} tindakan.`}>
        {logs.length === 0 ? (
          <Empty>Belum ada tindakan admin.</Empty>
        ) : (
          <ul className="-my-1 divide-y divide-line">
            {logs.map((l) => {
              const admin = people.get(String(l.adminId));
              const target = l.targetId ? people.get(String(l.targetId)) : undefined;
              const adminId = String(l.adminId);
              return (
                <li key={String(l._id)} className="flex gap-3 py-3">
                  <Avatar id={adminId} name={admin?.name ?? "?"} v={admin?.avatarAt} className={cn("size-8 shrink-0 text-xs", avatarTone(adminId))} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="leading-snug">
                      <b>{admin?.name ?? "Admin"}</b> {(ACTION_LABEL[l.action] ?? l.action).toLowerCase()}
                      {l.targetId && (
                        <>
                          {" "}
                          <span className="text-muted">·</span>{" "}
                          <Link href={`/admin/pengguna/${l.targetId}`} className="font-semibold text-primary hover:underline">
                            {target?.name ?? "(akun dihapus)"}
                          </Link>
                        </>
                      )}
                    </p>
                    {l.detail && <p className="mt-0.5 text-[13px] text-muted [overflow-wrap:anywhere]">{l.detail}</p>}
                  </div>
                  <time className="shrink-0 text-xs text-muted" dateTime={new Date(l.createdAt).toISOString()}>
                    {timeAgo(l.createdAt)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
        <Pager page={page} pages={pages} href={(p) => url({ hal: p })} label="Halaman log" />
      </Section>
    </div>
  );
}
