import { appIcon } from "@/lib/app-icon";

// Ikon PWA 192×192 (dipakai manifest.ts)
export const dynamic = "force-static";

export function GET() {
  return appIcon(192);
}
