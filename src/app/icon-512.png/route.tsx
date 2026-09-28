import { appIcon } from "@/lib/app-icon";

// Ikon PWA 512×512 (dipakai manifest.ts)
export const dynamic = "force-static";

export function GET() {
  return appIcon(512);
}
