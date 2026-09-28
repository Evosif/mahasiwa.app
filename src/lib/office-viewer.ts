import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { authSecret } from "./secret";

/**
 * Penampil DOCX/PPTX dari Microsoft (Office Online, seperti pelajarin.ai): iframe `view.officeapps.live.com` yang
 * mengambil file lewat tautan berjangka `/api/office/<token>/<nama file>` (tanpa login, ditandatangani HMAC).
 * Server Microsoft harus bisa menjangkau aplikasi, jadi di localhost/jaringan lokal kembali ke penampil bawaan.
 */

/** Batas ukuran file penampil Office publik (Word & PowerPoint). */
export const OFFICE_MAX_BYTES = 10 * 1024 * 1024;

// Masa berlaku dibulatkan per 6 jam supaya alamatnya stabil (Microsoft bisa memakai cache), berlaku 6–12 jam.
const WINDOW = 6 * 3600_000;

function sign(payload: string) {
  return createHmac("sha256", authSecret()).update(`office:${payload}`).digest("base64url").slice(0, 32);
}

export function fileToken(id: string, index: number) {
  const exp = (Math.ceil(Date.now() / WINDOW) * WINDOW + WINDOW).toString(36);
  const payload = `${id}.${index}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function readFileToken(token: string): { id: string; index: number } | null {
  const [id, idx, exp, sig, ...rest] = token.split(".");
  if (!id || !idx || !exp || !sig || rest.length) return null;
  const expected = Buffer.from(sign(`${id}.${idx}.${exp}`));
  const got = Buffer.from(sig);
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;
  if (parseInt(exp, 36) < Date.now()) return null;
  const index = Number(idx);
  if (!/^[a-f\d]{24}$/.test(id) || !Number.isInteger(index) || index < 0) return null;
  return { id, index };
}

/** Alamat publik aplikasi (`APP_URL`, atau dari header permintaan). null = localhost/jaringan lokal. */
export async function publicOrigin() {
  const env = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (env) return env;
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  const name = host.replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  if (!name || /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$)/.test(name) || name.endsWith(".local")) return null;
  const proto = (h.get("x-forwarded-proto") ?? "https").split(",")[0].trim();
  return `${proto}://${host}`;
}

/** `embed` = di dalam iframe halaman Dokumen, `view` = layar penuh di tab baru. */
export function officeViewerUrl(origin: string, id: string, index: number, fileName: string, mode: "embed" | "view" = "embed") {
  const file = `${origin}/api/office/${fileToken(id, index)}/${encodeURIComponent(fileName)}`;
  return `https://view.officeapps.live.com/op/${mode}.aspx?src=${encodeURIComponent(file)}`;
}
