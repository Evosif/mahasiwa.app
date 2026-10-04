import { z } from "zod";
import { connectDB } from "@/lib/db";
import { jsonError } from "@/lib/api";
import { todayWIB } from "@/lib/date";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { ACTIVE_GUEST_MS, inAppBrowser, sourceOf } from "@/lib/guest-onboarding";
import { STEP_ORDER, sanitizeAnswers, type StepKey } from "@/lib/onboarding-draft";
import { GuestOnboarding } from "@/models/GuestOnboarding";

const short = (max: number) => z.string().max(max).optional().default("");

const Body = z.object({
  gid: z.string().regex(/^[A-Za-z0-9-]{16,64}$/),
  event: z.enum(["open", "step", "account-attempt", "account-error"]),
  step: z.enum([...STEP_ORDER] as [StepKey, ...StepKey[]]).optional(),
  answers: z.record(z.string(), z.unknown()).optional(),
  error: short(200),
  meta: z
    .object({
      ref: short(300),
      landing: short(200),
      utm: z.object({ source: short(60), medium: short(60), campaign: short(60) }).optional(),
      device: z.enum(["hp", "tablet", "desktop"]).optional().default("hp"),
      standalone: z.boolean().optional().default(false),
      lang: short(16),
    })
    .optional(),
});

const empty = () => new Response(null, { status: 204 });

/**
 * Pelacakan tamu di kenalan (/onboarding) SEBELUM punya akun, untuk dasbor admin `/admin/onboarding`: layar yang dicapai,
 * jawaban sejauh ini, dan asal kunjungan. Terbuka tanpa login, jadi: hanya bisa menulis catatan tamunya sendiri (kode
 * acak `gid`), semua isian divalidasi/dipotong, dan dibatasi per IP (pembuatan tamu baru lebih ketat). Alamat IP tidak disimpan.
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`guest-track:${ip}`, 600, 60_000)) return jsonError("Terlalu banyak permintaan.", 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Permintaan tidak valid");
  const { gid, event, step, answers, error, meta } = parsed.data;
  if (!rateLimit(`guest-track-gid:${gid}`, 90, 60_000)) return empty();

  await connectDB();
  const now = new Date();
  const known = await GuestOnboarding.findOne({ gid }).select("lastAt linked").lean();
  if (known?.linked) return empty(); // sudah jadi akun: catatannya tidak diubah lagi
  if (!known && !rateLimit(`guest-new:${ip}`, 200, 3600_000)) return empty(); // Wi-Fi kampus = satu IP, jadi cukup longgar

  const ua = req.headers.get("user-agent") ?? "";
  const inApp = inAppBrowser(ua);
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();

  const set: Record<string, unknown> = { lastAt: now };
  const inc: Record<string, number> = {};
  const update: Record<string, unknown> = { $set: set, $inc: inc };
  if (step) {
    set.step = step;
    update.$min = { [`stepAt.${step}`]: now };
  }
  if (answers) set.answers = sanitizeAnswers(answers);
  // Kunjungan baru = membuka lagi setelah jeda; ketukan berulang/dua tab tidak dihitung dobel
  if (event === "open" && (!known || now.getTime() - known.lastAt.getTime() > ACTIVE_GUEST_MS)) inc.visits = 1;
  if (event === "account-attempt") inc.accountAttempts = 1;
  if (event === "account-error" && error) update.$push = { accountErrors: { $each: [error], $slice: -5 } };
  if (!Object.keys(inc).length) delete update.$inc;

  if (!known) {
    update.$setOnInsert = {
      day: todayWIB(),
      startedAt: now,
      device: meta?.device ?? "hp",
      standalone: meta?.standalone ?? false,
      lang: meta?.lang ?? "",
      referrer: meta?.ref ?? "",
      landing: meta?.landing ?? "",
      utm: meta?.utm ?? {},
      inApp,
      source: sourceOf({ utm: meta?.utm?.source ?? "", referrer: meta?.ref ?? "", inApp, host }),
    };
  }
  await GuestOnboarding.updateOne({ gid }, update, { upsert: true }).catch((err) => {
    if ((err as { code?: number })?.code !== 11000) throw err; // dua detak pertama bersamaan: yang kedua cukup diabaikan
  });
  return empty();
}
