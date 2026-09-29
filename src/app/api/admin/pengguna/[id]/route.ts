import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { adminFromSession, forgetInternal, isAdmin, logAdmin } from "@/lib/admin";
import { forget } from "@/lib/memo";
import { forgetGate } from "@/lib/auth";
import { BAN_DAYS, banDaysLabel } from "@/lib/moderation";
import { appOrigin, createResetLink } from "@/lib/password-reset";
import { User } from "@/models/User";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("blokir"), days: z.number().refine((d) => (BAN_DAYS as readonly number[]).includes(d)), reason: z.string().trim().max(300).default("") }),
  z.object({ action: z.literal("buka-blokir") }),
  z.object({ action: z.literal("paksa-keluar") }),
  z.object({ action: z.literal("sembunyikan"), hidden: z.boolean() }),
  z.object({ action: z.literal("catatan"), note: z.string().max(2000) }),
  z.object({ action: z.literal("internal"), internal: z.boolean() }),
  z.object({ action: z.literal("reset-sandi") }),
]);

/** Tindakan admin pada satu pengguna: blokir / buka blokir, paksa keluar, sembunyikan dari peringkat, akun uji, catatan admin. */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const admin = await adminFromSession(session.userId);
  if (!admin) return jsonError("Tidak ditemukan", 404);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return jsonError("Permintaan tidak valid");
  const body = parsed.data;
  const target = await User.findById(id).select("email name").lean();
  if (!target) return jsonError("Pengguna tidak ditemukan", 404);
  if (body.action !== "catatan" && (String(target._id) === String(admin._id) || isAdmin(target.email)))
    return jsonError("Tindakan ini tidak bisa dilakukan pada akun admin.", 400);

  switch (body.action) {
    case "blokir": {
      const until = body.days ? new Date(Date.now() + body.days * 86_400_000) : null;
      // Sesi tidak dicabut: pengguna diarahkan ke /diblokir (alasan & lamanya) dan semua API membalas 403
      await User.updateOne({ _id: id }, { $set: { bannedAt: new Date(), bannedUntil: until, banReason: body.reason } });
      logAdmin(admin._id, "blokir", id, `${banDaysLabel(body.days)}${body.reason ? ` · ${body.reason}` : ""}`);
      break;
    }
    case "buka-blokir":
      await User.updateOne({ _id: id }, { $set: { bannedAt: null, bannedUntil: null, banReason: "" } });
      logAdmin(admin._id, "buka-blokir", id);
      break;
    case "paksa-keluar":
      await User.updateOne({ _id: id }, { $inc: { sessionVersion: 1 } });
      logAdmin(admin._id, "paksa-keluar", id);
      break;
    case "sembunyikan":
      await User.updateOne({ _id: id }, { $set: { hideFromBoard: body.hidden } });
      logAdmin(admin._id, body.hidden ? "sembunyikan" : "tampilkan", id);
      break;
    case "internal":
      await User.updateOne({ _id: id }, { $set: { internal: body.internal } });
      forgetInternal();
      forget("admin:lifecycle");
      logAdmin(admin._id, body.internal ? "tandai-uji" : "hapus-uji", id);
      break;
    case "reset-sandi": {
      // Tautan reset 24 jam untuk dikirim admin (mis. lewat WhatsApp) bila pengguna lupa kata sandi & email belum aktif
      const link = await createResetLink(id, appOrigin(req), 24);
      logAdmin(admin._id, "reset-sandi", id);
      return NextResponse.json({ ok: true, link });
    }
    case "catatan":
      await User.updateOne({ _id: id }, { $set: { adminNote: body.note.trim() } });
      logAdmin(admin._id, "catatan", id, body.note.trim().slice(0, 120));
      break;
  }
  forgetGate(String(id));
  return NextResponse.json({ ok: true });
});
