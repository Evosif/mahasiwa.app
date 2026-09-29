import Link from "next/link";
import { eventLabel } from "@/lib/admin-stats";
import { cn, formatNumber, timeAgo } from "@/lib/utils";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Event } from "@/models/Event";
import { Empty } from "./ui";

export type FeedItem = { key: string; userId: string; name: string; avatarAt?: number | null; event: string; count: number; at: Date };

/**
 * Aktivitas terbaru dari Event (satu dokumen per pengguna × kejadian × hari; `lastAt` = terakhir kali terjadi hari itu,
 * `count` = berapa kali hari itu). Bukan log per klik, tapi cukup untuk melacak siapa melakukan apa & kapan.
 */
export async function loadFeed(filter: Record<string, unknown>, limit: number, skip = 0): Promise<FeedItem[]> {
  const events = await Event.find({ lastAt: { $ne: null }, ...filter }).sort({ lastAt: -1 }).skip(skip).limit(limit).lean();
  const users = new Map(
    (await User.find({ _id: { $in: [...new Set(events.map((e) => String(e.userId)))] } }).select("name avatarAt").lean()).map((u) => [String(u._id), u]),
  );
  return events.map((e) => {
    const u = users.get(String(e.userId));
    return { key: String(e._id), userId: String(e.userId), name: u?.name ?? "(akun dihapus)", avatarAt: u?.avatarAt, event: e.name, count: e.count ?? 1, at: e.lastAt! };
  });
}

export function Feed({ items, showUser = true, empty = "Belum ada aktivitas tercatat." }: { items: FeedItem[]; showUser?: boolean; empty?: string }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="-my-1 divide-y divide-line">
      {items.map((it) => (
        <li key={it.key} className="flex items-center gap-3 py-2.5">
          {showUser && <Avatar id={it.userId} name={it.name} v={it.avatarAt} className={cn("size-8 text-xs", avatarTone(it.userId))} />}
          <div className="min-w-0 flex-1 text-sm">
            {showUser && (
              <Link href={`/admin/pengguna/${it.userId}`} className="block truncate font-semibold hover:text-primary">
                {it.name}
              </Link>
            )}
            <p className={cn("truncate", showUser ? "text-[13px] text-muted" : "font-medium")}>
              {eventLabel(it.event)}
              {it.count > 1 && <span className="text-muted"> · {formatNumber(it.count)}× hari itu</span>}
            </p>
          </div>
          <time dateTime={new Date(it.at).toISOString()} className="shrink-0 text-xs text-muted" title={new Date(it.at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}>
            {timeAgo(it.at)}
          </time>
        </li>
      ))}
    </ul>
  );
}
