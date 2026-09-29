import { withAuth } from "@/lib/api";
import { internalIds } from "@/lib/admin";
import { DEVICES, sectionOf } from "@/lib/usage";
import { todayWIB } from "@/lib/date";
import { Visit } from "@/models/Visit";

const SESSION_GAP = 30 * 60_000; // jeda lebih lama = sesi baru
const MAX_SEC = 60; // satu detak paling banyak 60 detik (klien mengirim tiap 30 detik)
const empty = () => new Response(null, { status: 204 });

/**
 * Detak pemakaian dari UsageTracker: `{ path, sec, view?, device?, pwa? }`. Menambah waktu aktif ke sesi yang sedang
 * berjalan (atau membuat sesi baru). Akun admin/uji tidak dicatat. Tidak pernah membalas galat ke klien.
 */
export const POST = withAuth(async (req, session) => {
  let body: { path?: unknown; sec?: unknown; view?: unknown; device?: unknown; pwa?: unknown };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return empty();
  }
  const sec = Math.max(0, Math.min(MAX_SEC, Math.round(Number(body.sec) || 0)));
  const view = body.view === true;
  if ((!sec && !view) || typeof body.path !== "string") return empty();
  if ((await internalIds()).some((id) => String(id) === session.userId)) return empty();

  const section = sectionOf(body.path.slice(0, 200));
  const device = (DEVICES as readonly string[]).includes(String(body.device)) ? String(body.device) : "desktop";
  const now = new Date();
  const inc: Record<string, number> = { activeSec: sec, [`sections.${section}`]: sec };
  if (view) {
    inc.views = 1;
    inc[`hits.${section}`] = 1;
  }
  const updated = await Visit.findOneAndUpdate(
    { userId: session.userId, lastAt: { $gte: new Date(now.getTime() - SESSION_GAP) } },
    { $set: { lastAt: now, exit: section }, $inc: inc },
    { sort: { lastAt: -1 }, projection: { _id: 1 } },
  );
  if (!updated) {
    await Visit.create({
      userId: session.userId, day: todayWIB(), startAt: now, lastAt: now, activeSec: sec, views: view ? 1 : 0,
      sections: { [section]: sec }, hits: view ? { [section]: 1 } : {}, entry: section, exit: section, device, pwa: body.pwa === true,
    });
  }
  return empty();
});
