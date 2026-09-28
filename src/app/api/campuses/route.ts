import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { searchCampuses } from "@/lib/campuses";

export const GET = withAuth(async (req) => {
  const query = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json({ campuses: searchCampuses(query) }, { headers: { "Cache-Control": "no-store" } });
});
