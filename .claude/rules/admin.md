---
paths:
  - "src/app/**/admin/**"
  - "src/lib/admin*.ts"
  - "src/lib/moderation.ts"
  - "src/lib/track.ts"
  - "src/lib/usage.ts"
---

# Admin dashboard & account moderation

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Labels in quotes are the literal Indonesian UI strings.

## Access and structure (2026-09-28)
- **Measure before adding:** `track(userId, name)` (`src/lib/track.ts`, model `Event` = user × event × day) records visits, opened pages (`buka:*`), and actions (`bab-selesai`, `kuis-selesai`, `jawab-soal`, `jelaskan`, …).
- `/admin` is only for the emails in `ADMIN_EMAILS` (`src/lib/admin.ts`). API routes under `/api/admin/*` answer 404 to everyone else.
- **There is no "Admin" entry in the main app sidebar** (removed at the owner's request 2026-09-28; admins type `/admin` themselves). Do not add it back.
- Non-admins get the **same default 404 as a random URL**. That is why `/admin` lives in its own route group `src/app/(admin)/admin/` with a layout that checks admin (`requireAdmin` → `notFound()` in the layout = root `not-found.tsx`). Do not move it back into `(app)` (the 404 would show the sidebar) and do not create a custom 404 page.
- The shared sidebar shell is `src/components/AppShell.tsx`.
- **Each section = its own page** (2026-09-28; a single tabbed dashboard was rejected: "confusing, chaotic, tiring"). Under `/admin/*` the sidebar swaps to a grouped **admin menu** (`ADMIN_NAV` in `src/lib/nav.ts`). The "Admin" label next to the logo was **removed** at the owner's request; "Kembali ke aplikasi" is at the bottom; the timer and Bantuan are hidden; a red badge = unhandled reports from `adminCounts`; no full prefetch because each page is heavy.

## Pages
**Analisa**
- **Ringkasan** `/admin`: 4 KPIs, active-user trend vs previous period, "Perlu perhatian", latest activity and sign-ups (old `?tab=` links redirect).
- **Pertumbuhan:** trends of sign-ups/XP/materials/quizzes, activation funnel + activation speed (median sign-up → first material/quiz), retention D1/D7/D30 + cohorts.
- **Kenalan Tamu** (`/admin/onboarding`): guests before they have an account; see `onboarding.md`.
- **Keterlibatan** (from `Visit` sessions): median session length, study minutes per day, "langsung keluar" (= session < 30 s), reaching the onboarding minutes goal, time per section, entry/exit table + exit rate per section, devices and PWA.
- **Risiko Berhenti:** lifecycle segments in `src/lib/admin-segments.ts` (Tidak lanjut / Baru / Rajin / Kadang-kadang / Mulai malas / Tertidur / Berhenti); activity decline 14 vs 14 days, streak just broken, frequent immediate exits, stop after how many active days.
- **Aktivitas:** online now (15 min), heatmap day × hour, activity feed from `Event.lastAt` with type filter and `?pengguna=`.
- **Pemakaian Fitur:** opened vs used, most diligent, did quiz scores rise?
- **Demografi:** onboarding answers and campuses.

**Kelola**
- **Pengguna:**
  - Status dropdown = engagement segment + Belum onboarding / Diblokir / Disembunyikan / Akun admin & uji, each with a count; "Waktu 7 hr" column, search, sort, **CSV export** `/api/admin/pengguna/ekspor`; filters in `src/lib/admin-users.ts`.
  - Detail `/admin/pengguna/[id]`: sub-pages via `?bagian=` Ringkasan / Aktivitas [per-day trail] / Materi & Laporan / Catatan Admin. Actions: **Blokir** 1/3/7/30 days or forever + reason, Buka blokir, **Paksa keluar**, hide from ranking, **mark as test account**, internal note → `POST /api/admin/pengguna/[id]`. Ringkasan shows segment and active time; Aktivitas shows minutes per day + last session. Actions do not apply to admin accounts.
- **Laporan:** inbox of "Laporkan kesalahan" (Belum ditangani / Selesai, `Report.resolvedAt`, `PATCH /api/admin/laporan/[id]`).
- **Konten & AI:** failed/stuck materials (> 30 min), AI requests per day and per feature, heaviest AI users, sources, courses. AI **tokens** per feature (`AiUsage` = day × feature × calls/tokensIn/tokensOut, recorded by `recordUsage` in `src/lib/ai.ts` from provider responses; chat streams are estimates from text length) — the real cost number, unlike the request counts which are inferred from events.

**Sistem**
- **Kualitas Data** (`/admin/data`): excluded accounts, test-account candidates from email/name patterns, anomalies (XP > 500/day, sessions active > 4 h, AI > 150/day), since when each datum has been recorded.
- **Log Admin:** model `AdminLog`; every admin action goes through `logAdmin`.

## Clean data
All analytics pages exclude admin accounts + `User.internal` (`internalIds()` in `src/lib/admin.ts`, cached 1 min; `activeDays({ exclude })`). Laporan does not exclude them.

## Active time tracking
- `UsageTracker` (in the `(app)` layout; not mounted for admin/test accounts) counts seconds only while the tab is visible and there was interaction within 2 minutes. It sends a heartbeat every 30 s and when changing page/closing the tab to `POST /api/track` (max 60 s per heartbeat, new session after a > 30 min gap, URL → section name via `sectionOf` in `src/lib/usage.ts`) → model `Visit` (`activeSec`, `sections`/`hits` per section, `entry`/`exit`, device, PWA).
- Charts in `charts.tsx`: `TrendChart` (line + area, grey line = previous period, guide line + tooltip, ←/→, "Lihat data"), `Heatmap`; `Kpi` tiles can take a `trend` (sparkline).
- Data helpers in `src/lib/admin-stats.ts` (active day = visit ∪ day with XP, `eventLabel`, `AI_EVENTS`).

## Account moderation (2026-09-28, `src/lib/moderation.ts`)
- User fields: `bannedAt` / `bannedUntil` (empty = permanent) / `banReason`, `hideFromBoard`, `sessionVersion`, `adminNote`.
- **Banned:** `requireUser` redirects to `/diblokir` (reason + duration + sign-out), APIs answer 403 (`sessionBlock` in `src/lib/auth.ts`; status cached 30 s per instance, `forgetGate` when an admin acts), login is refused with the reason. Expired temporary bans are cleaned up automatically (`clearExpiredBans` in the admin layout and when the user returns).
- **"Paksa keluar"** = `sessionVersion` is incremented → old JWTs (claim `sv`) are rejected, and the page redirects to `GET /api/auth/logout` (clears the cookie → /login).
- Banned/hidden users don't appear on the Leaderboard (`ON_BOARD`).
