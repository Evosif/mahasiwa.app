import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { searchCampuses } from "@/lib/campuses";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Terbuka tanpa login: kolom kampus di kenalan (onboarding) dipakai sebelum akun dibuat. Isinya daftar statis.
export async function GET(req: Request) {
  if (!rateLimit(`campuses:${clientIp(req)}`, 600, 60_000)) return jsonError("Terlalu banyak permintaan. Coba lagi sebentar.", 429);
  const query = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json({ campuses: searchCampuses(query) }, { headers: { "Cache-Control": "no-store" } });
}
