---
paths:
  - "src/components/Sidebar.tsx"
  - "src/components/AppShell.tsx"
  - "src/components/FocusTimer.tsx"
  - "src/components/NoteIcons.tsx"
  - "src/lib/nav.ts"
---

# Sidebar, Focus Timer & Materi menu

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Text in quotes (`"Timer Fokus"`, `"Mulai"`, …) is the literal Indonesian UI string.

## Desktop: top bar + sidebar (redesign 2026-12-18, owner's reference: Quizlet)
- **Top bar** (`src/components/TopBar.tsx`, fixed, 64px, `bg-paper`, no border, desktop only): ☰ (widen/collapse the sidebar; replaces the old "Disematkan" button) + logo (not clickable in the user app); search pill in the middle (GET `/cari?q=`); right: Timer Fokus (icon; ring + countdown while running; panel opens under it), streak pill (→ `/streak`; colored flat flame only when the streak is ≥ `HOT_STREAK` = 7), round orange `+` = "Materi Baru" (`NewMaterialButton`), avatar → menu Profil / Bantuan / Mode Gelap-Terang. Admin area: no search/timer/streak/+, "Kembali ke aplikasi" instead.
- **Sidebar** sits under the top bar (`top-16`), same `bg-paper` as the page, no border, **menu only**: Dashboard · Mata Kuliah · Ujian | Leaderboard · Streak · Profil (thin dividers), then "MATERI" + the material menu when a material is open. 44px rows, 15px text, 20px icons, `rounded-2xl`; collapsed = 72px icon rail (labels hidden, no hover-expand). Icon centers sit at x = 36px, aligned with the ☰ button. The bottom utility rows (Timer, Bantuan, Disematkan, Mode Gelap) were moved out — that cluster plus too many rows was what felt "overwhelming".
- Fixed things under the bar: `.chat-page` (`top: 64px`), docked chapter chat (`lg:top-16`), chapter editor toolbar (`lg:top-[76px]`), mind map height (`100dvh-136px`), `scroll-padding-top: 80px`.
- Phone/tablet are unchanged: floating ☰ + drawer (with Timer, Bantuan, theme rows) + streak pill.

## Sidebar details (`src/components/Sidebar.tsx`, 240px wide)
- **Drawer (phone/tablet):** logo + ✕, "MENU" label, rows 40px / 14px text on `bg-card`. Active item = light orange background + orange text, no line/outline (same on desktop).
- **Icons (2026-12-18):** main menu = **monochrome line icons** from `src/components/NavIcons.tsx` (20px, stroke 1.7; Dashboard four tiles, Mata Kuliah tabbed folder, Ujian exam sheet with a check, Leaderboard trophy, Streak flame, Profil head & shoulders). The active item's icon gets a thin fill of the text color (`.nav-tint` + `[aria-current="page"]` in `globals.css`), no new color. Materi menu (`NoteIcons`), bottom rows and admin menu keep their line icons (18px).
  - **Rejected:** colorful flat icons on every row with bold 48px rows and orange-bordered active boxes (owner: "aneh banget, over banget… overwhelming"), and a house for Dashboard ("masa rumah sih").
  - **Color only for special states:** the Streak icon (sidebar and the phone streak pill) becomes the colored flat flame (`FlatIcon flame`) when the streak is ≥ `HOT_STREAK` (7 days, `Sidebar.tsx`; owner: "ketika streak user gila banget baru deh iconnya jadi api").
- **The logo + "mahasiswa.app" wordmark is not clickable** in the user app (desktop sidebar and mobile drawer; owner request 2026-10-05) — it is display only (`Logo href={null}`). In the admin area it still links to `/admin`.
- **Menu order** (2026-09-28: learn → progress → account): Dashboard, Mata Kuliah, Ujian, Leaderboard, Streak, Profil.
- **Drawer, below a divider:** Timer Fokus, Bantuan (link to `/bantuan`), Dark/Light mode. (Desktop has these in the top bar.)
- The **"Keluar" (logout) button** in the desktop/mobile sidebar was removed at the owner's request; logout stays in Profil.
- **Removed at the owner's request (2026-09-27), do not re-add:** Bantuan Tugas (`/tugas`) and Alat AI (`/alat`).

## Focus Timer (2026-09-28)
The owner was confused because the timer used to move around and a floating pill covered content. **There is no floating pill anymore.**
- **Desktop:** a timer button in the top bar on **every page** (2026-12-18; it used to be a sidebar row). While running: progress ring + orange countdown. Clicking opens a panel under the button at the top right (`.focus-panel`): solid card `border-2 border-line bg-card` like the other app cards, **not** glass; no dark backdrop. Contents: icon chip + Quicksand title, segmented choice like the Flashcards tabs, ring in the theme color, `Button size="lg"` + outlined icon button.
- **Phone/tablet:** a row in the ☰ drawer → bottom sheet. While a session is active the ☰ button gets a small progress-ring badge.
- "Mulai" closes the panel; finishing a session reopens it.
- The finished-session banner (`t.done`) follows the current mode color (2026-10-07): `bg-primary-soft text-primary` while in Fokus, `bg-success-soft text-success` while in Istirahat. The panel auto-switches mode the moment a session ends, so the banner must speak the same color as the ring.
- State is shared through a module store in `FocusTimer.tsx` (`useFocusTimer`, `TimerIcon`, `openFocusTimer`); the `<FocusTimer />` host lives in the layout and receives `dailyMinutes` from `AppShell`. Do not add per-page timer positioning rules.
- **Initial default follows onboarding** (2026-10-07): `seedFocusDefaults` maps the Kenalan answer `preferences.dailyMinutes` → first-time defaults (10 → 10/3, 60 → 50/10, 20/30 → 25/5). Only applies while the user has never saved their own settings (`mhs_focus` in localStorage); never overwrites a saved choice. Admin shell doesn't load `preferences`, so admins always get 25/5.

## Materi menu (`MATERIAL_NAV` in `src/lib/nav.ts`)
Shown as "MATERI" in the sidebar while a single material is open.
- **Order follows the learning flow** (2026-09-28), **not** pelajarin.ai's: understand first (Bab, Mind Map, Istilah, Chat), then practice from light to exam-ready (Flashcards, Kuis, Soal Ujian = slug `prediksi`, Ringkasan Kilat). **Dokumen is always last** (it only previews the uploaded file; the owner rejected Dokumen in the middle). Icons in pelajarin.ai style live in `src/components/NoteIcons.tsx`.
- Each section has its own page: `/materi/[id]/flashcard|kuis|prediksi|ringkasan|tutor|mindmap|istilah|dokumen|cetak`. On phone/tablet the menu is in the ☰ drawer (titled "MATERI").
- The chip row Bab/Flashcards/Kuis/Chat above the page title (`MaterialNav`) was **removed** as messy (2026-09-27). Don't bring it back.
- Pages opened from inside a material **must** stay under `/materi/[id]/…` so the Materi menu doesn't disappear (e.g. taking a quiz = `/materi/[id]/kuis/[quizId]`; the old `/kuis/[id]` only redirects).
