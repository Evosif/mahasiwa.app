import { Card } from "@/components/ui";
import { TUGAS_MODES } from "../modes";

export function ModeSwitcher() {
  return (
    <Card>
      <h3 className="mb-2 text-sm font-bold">Tips</h3>
      <ul className="space-y-2 text-xs text-muted">
        {TUGAS_MODES.map((m) => (
          <li key={m.key} className="flex gap-2">
            <m.icon className="size-4 shrink-0 text-primary" />
            <span>
              <b className="text-ink">{m.label}:</b> {m.desc}
            </span>
          </li>
        ))}
        <li>Kamu bisa minta ganti gaya kapan saja, mis. &quot;jelaskan lebih sederhana&quot; atau &quot;periksa jawabanku ini: …&quot;.</li>
      </ul>
    </Card>
  );
}
