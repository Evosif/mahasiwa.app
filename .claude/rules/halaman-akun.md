---
paths:
  - "src/app/**/leaderboard/**"
  - "src/app/**/level/**"
  - "src/app/**/profil/**"
  - "src/app/**/mata-kuliah/**"
  - "src/app/**/cari/**"
  - "src/lib/levels.ts"
  - "src/lib/courses.ts"
---

# Leaderboard, Level, Profil, Mata Kuliah & Cari

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there.

- **Leaderboard** (`/leaderboard`, 2026-09-28): page 1 = a **top-3 podium** (#2 left, #1 center with a crown, #3 right; medal rings; campus shown as its abbreviation); ranks 4+ = compact rows without crowns. The "Peringkatmu" / "Kampusmu" cards are summaries (#rank, "N XP lagi untuk menyalip X" + bar), not copies of a row, and are **hidden when you are on the podium** (owner: "looks overlapped") and, on an empty board, when you have no rank yet (the Empty state already greets; diringkas 2026-10-26). The weekly empty hint says "Kumpulkan XP minggu ini…" instead of "pertamamu".
- **Level** (numbers + XP only):
  - **Level titles/ranks were removed at the owner's request (2026-10-07: "useless"), and the `/level` page was deleted entirely the same day. Do not bring back per-level titles, tier groups (Mulai/Rutin/Paham/Unggul/Puncak), or a dedicated level page.**
  - Single source: `src/lib/levels.ts` (`levelFromXp`; XP for level n = 50·(n−1)²; `xp.ts` only re-exports). The level shows only on the Dashboard Level card (Zap icon chip, "Level N", "N XP lagi ke Level N+1", progress bar — **static, not clickable, no pointer**) and on the Profil identity card (static "Level N" chip + progress bar).
- **Profil** (`/profil`, diringkas 2026-10-26): identity card + level progress bar, then **Statistik Belajar** as 8 tiles (Streak + record, Total XP + last 7 days, total Rank, Active days, Materials + chapters read, Quiz + average, Cards mastered; streak record via `bestStreak` in `xp.ts`). Then **Preferensi Belajar** as compact chips (not a long row list) with an "Ubah" link to `/onboarding?edit=1`, **Pengaturan Tampilan** (short descriptions), and one **Akun** section that merges the name/campus form (`ProfileForm`), password, leaderboard visibility, logout, and delete — the old separate "Pengaturan Profil" section and the "Bergabung sejak" row (already shown in the Active-days stat sub) were removed. Once a campus is chosen, the Kampus field (`CampusField`, also used in onboarding) shows as a campus card + "Ganti" instead of a search box.
- **Search in notes** (`/cari?q=`): finds concepts in the content of all notes and terms (not just titles) → chapter + sentence (`sentenceAround` in `chapters.ts`, highlight `src/components/Highlight.tsx`). Entry point: the "Cari materi atau konsep…" field on the Dashboard (Enter, or the "Cari … di isi semua catatan" link).
- **Course exam date** (`Course.examDate/examLabel`, `PUT /api/courses/[id]/exam`, `ExamDate.tsx` on the course detail; `upcomingExams` / `daysUntil` / `countdown` in `src/lib/courses.ts`): a pill like "UTS Ekonomi · 5 hari lagi" on the Dashboard (when ≤ 30 days away) and on the course detail.
- **Mata Kuliah** (`/mata-kuliah`) mimics pelajarin.ai: "Tambah" button, search box, cards (folder icon `FolderIcon`, ✏️ rename and 🗑️ delete, material count), pagination.
  - Detail `/mata-kuliah/[id]`: title + "N materi · M ujian", sections **Materi** and **Ujian** (predictions).
  - Use the word "materi", not "catatan" (catatan = the chapter content the AI writes).
  - Model `Course`; materials and predictions link through the name in `subject` (compared case-insensitively, `SAME_NAME`). Renaming also changes `subject`; deleting only detaches materials (it does not delete them). Helpers in `src/lib/courses.ts`.
