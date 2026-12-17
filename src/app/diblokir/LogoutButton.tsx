"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="lg"
      variant="secondary"
      className="mt-6 w-full"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const res = await fetch("/api/auth/logout", { method: "POST" });
          if (!res.ok) return;
          router.replace("/login");
          router.refresh();
        } catch {
          // gagal jaringan: biarkan tombol aktif lagi
        } finally {
          setBusy(false);
        }
      }}
    >
      Keluar
    </Button>
  );
}
