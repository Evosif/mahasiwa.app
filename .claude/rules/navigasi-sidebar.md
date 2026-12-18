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

## Desktop sidebar (`src/components/Sidebar.tsx`, 240px wide)
- **Layout (redesign 2026-12-18, branch `redesign-jingga`):** the sidebar is a **white surface (`bg-card`) with a 2px `border-line` edge** so it separates from the light-grey content (`paper`); the owner said the old paper-on-paper sidebar "terlalu menyatu sama kontennya". Logo (Maha v7 head) + wordmark at the top, no "MENU" label. Main menu rows are 48px, bold 15px, with **flat colored icons 28px** (`FlatIcon`/`FlatFolder`, Duolingo-like): Dashboard `grid` (four orange tiles — a house was rejected: "masa rumah sih"; multicolor tiles → owner: "jingga semua"), Mata Kuliah blue folder, Ujian `exam`, Leaderboard `trophy`, Streak `flame`, Profil `user`. The Materi menu and the bottom rows are 40px semibold 14px rows with **flat icons 22px** (`MATERIAL_FLAT` in `Sidebar.tsx`: book, mindmap, term, chat, cards, quiz, exam, bolt, doc; current chapter `page`; Timer `timer` — the progress ring while running; Bantuan `help`; Sematkan `panel`; theme `moon`/`sun`). Only the admin menu keeps line icons. Active item = `bg-primary-soft` + `border-2 border-primary/40` + orange text; the "Disematkan" toggle is only soft orange (no border). All icon centers sit at x = 31px so the 62px rail stays aligned. The mobile drawer uses the same rows on `bg-card` with a rounded right edge; the ☰ button and the streak pill are `border-2` cards (flame flat icon when the streak is lit).
- **The logo + "mahasiswa.app" wordmark is not clickable** in the user app (desktop sidebar and mobile drawer; owner request 2026-10-05) — it is display only (`Logo href={null}`). In the admin area it still links to `/admin`.
- **Menu order** (2026-09-28: learn → progress → account): Dashboard, Mata Kuliah, Ujian, Leaderboard, Streak, Profil.
- **Below a divider:** Timer Fokus, Bantuan (link to `/bantuan`), Disematkan (collapses the sidebar into a 62px icon rail that widens on hover), Dark/Light mode.
- The **"Keluar" (logout) button** in the desktop/mobile sidebar was removed at the owner's request; logout stays in Profil.
- **Removed at the owner's request (2026-09-27), do not re-add:** Bantuan Tugas (`/tugas`) and Alat AI (`/alat`).

## Focus Timer (2026-09-28)
The owner was confused because the timer used to move around and a floating pill covered content. **There is no floating pill anymore.**
- **Desktop:** a "Timer Fokus 25:00" row in the sidebar on **every page**. While running: progress-ring icon + "Fokus/Istirahat/Dijeda" + orange countdown (the icon rail shows the ring only). Clicking opens a panel beside the sidebar (`.focus-panel`): solid card `border-2 border-line bg-card` like the other app cards, **not** glass; no dark backdrop. Contents: icon chip + Quicksand title, segmented choice like the Flashcards tabs, ring in the theme color, `Button size="lg"` + outlined icon button.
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
