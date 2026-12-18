---
paths:
  - "src/app/**/flashcard/**"
  - "src/app/**/kuis/**"
  - "src/app/**/prediksi/**"
  - "src/app/**/ringkasan/**"
  - "src/app/api/quiz/**"
  - "src/app/api/flashcards/**"
  - "src/lib/quiz.ts"
  - "src/lib/srs.ts"
  - "src/lib/flashcards.ts"
  - "src/lib/xp.ts"
---

# Materi: practice (Flashcards, Quiz, Exam Questions, Quick Summary)

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Labels in quotes are the literal Indonesian UI strings.

## Flashcards page (`/materi/[id]/flashcard`, `FlashcardPanel`)
Mimics pelajarin.ai. Segmented tabs:
- **Belajar** (badge = number due): a big card "N kartu jatuh tempo" + "Mulai Belajar" → an SM-2 session `FlashcardReview`.
- **Semua Kartu:** 4 stats (Total / Tertunggak / Baru / Dikuasai), "1 / N", "Buat Ulang" button = replace all cards through AI (`replace: true`), flip card `FlipCard` + Sebelumnya/Selanjutnya, ←/→ keys.
- **Kelola:** "Tambah Kartu", list grouped per chapter with edit/delete icons.
- A card has a `topic` (chapter title, filled by AI) and `reviewedAt` (empty = Baru); Dikuasai = interval ≥ 21 days.
- Data through `loadDeck` / `toDeckCard` in `src/lib/flashcards.ts`; manual cards `POST /api/flashcards`, edit `PATCH /api/flashcards/[id]`. No Pro crown.
- The look is deliberately compact like pelajarin.ai: 600px column, cards with a thin border + thick base (`deckBox` = `border border-b-4`), 10–20px text. Do not enlarge.
- Review session (`FlashcardReview`, 2026-12-18): keyboard like Anki (Space/Enter = flip, 1–4 = Lupa/Sulit/Bisa/Mudah once flipped; ignored in inputs/dialogs and when the focused `FlipCard` already handled the key; hint line from `lg`); short `benar` sound for Bisa/Mudah, `selesai`/`target` sound on the last card, and `DailyGoalNote` on the "Sesi selesai" screen (from `status` of `POST /api/flashcards/[id]/review`).

## SRS (`src/lib/srs.ts`)
- SM-2 like Anki: a new card — Sulit/Bisa → tomorrow, Mudah → 4 days; then Sulit ×1.2, Bisa ×ease, Mudah ×ease×1.3; Lupa → 10 minutes and ease −0.2.
- The interval labels on the Lupa/Sulit/Bisa/Mudah buttons are computed per card (`nextInterval` + `intervalLabel`, `srs` data in `DeckCard`); a static "3 hari+" label used to disagree with the real schedule.

## Quiz (`/materi/[id]/kuis`, `QuizPanel`; 2026-09-27)
Mimics pelajarin.ai's "Mulai Quiz" card **without** the Pro crown.
- **One settings card:** **Bab** (one compact row "Semua bab · N bab · M sudah dibaca" → a checklist popup on **all** screen sizes, all selected initially; "already read" comes from `readChapters`), **Jenis soal** Pilihan Ganda / Benar-Salah / Isi Titik-titik (`QUIZ_TYPES` in `src/lib/quiz.ts`), **Jumlah** 5/10/15/20/30, **Tingkat**, button "Mulai Kuis (N soal)" + a seconds counter while waiting; below it "Kuis sebelumnya" (type, chapters, best score).
- **Phone (< 640px) must fit exactly one screen without scrolling** (the owner was angry about having to scroll): `.quiz-setup` is full-screen fixed like Mind Map.
  - Compact header "Kuis" + "← Materi"; one settings card (chapter = compact row → popup; question type = 3 small tiles with icon + label; count & difficulty = segmented choices; small uppercase labels); "Kuis sebelumnya" fills the empty middle (that space used to be empty and the history hid behind a Riwayat button; no quiz yet = a small `raise` mascot row); the "Mulai Kuis" button sticks to the bottom.
  - A version without a card where question types were a long list was **rejected** ("made it worse").
- **Tablet/desktop:** a normal one-column page `max-w-3xl` (header & card aligned), 3 question-type tiles (icon, name, description; no check circle), the Start button in the card footer. **Rejected** (2026-09-28, "messy, not neat"): a 2-column chapter card with an orange background and scrolling inside the card, and a left-aligned header while the card is centered.
- The selected segmented choice = grey like the Flashcards tabs (light orange looks muddy brown in dark mode).
- **Player on phones** is also **without page scrolling** (`.quiz-play` full-screen fixed): header "Soal n / N" + correct/wrong + "✕ Keluar", a segmented progress bar (not number buttons); only the question body can scroll if long (the explanation auto-scrolls into view); a button bar ‹ + Periksa/Berikutnya sticks to the bottom.
- **Generation:** `generateQuiz(id, { count, difficulty, type, chapters })` in `study/practice.ts` builds questions from the **selected chapter notes** (Qwen + reasoning, second Qwen model as fallback); every question stores its source `chapter`. True/False = options `["Benar","Salah"]`; fill-in = `answer` + `accepted` (graded by `blankMatches`: case/punctuation-insensitive; a one-letter typo is forgiven for answers ≥ 5 letters). Stored through the driver (`Quiz.collection`); `QuizAttempt.answers` mixes numbers and text.
- **Player (`QuizPlayer`):** **instant feedback** per question (Periksa → right/wrong + explanation + "Baca Bab n" + "Tanya AI"), progress bar, question numbers colored right/wrong, keyboard (1–4/A–D, B/S, Enter).
- **Learning-app feel (2026-12-18, owner: "like Duolingo, better"; no new practice mode):** after Periksa the action bar turns green/red (`bg-success-soft` / `bg-danger-soft`; phone = the sticky bottom bar, tablet/desktop = a rounded panel) with a check/cross circle + a short praise (`PRAISE`) or encouragement (`ENCOURAGE`, never a harsh verdict) + a "N beruntun" combo chip (≥ 2 correct in a row, only on the last checked question); the continue button is green (`Button variant="success"`, token `--success-solid`) after a correct answer, orange after a wrong one (red would read as "delete"). Sounds via `playSound` (`src/lib/sound.ts`, Web Audio, no files; `benar` / `salah` + 60 ms vibration / `selesai` / `target`), switchable in Profil → "Efek suara" (`mhs_sound`, default on).
- **Unfinished progress is kept on the device** (2026-12-18): every Periksa of a full run (not the practice round) writes `mhs_quiz_<quizId>` = answers + checked + pos to localStorage (7-day TTL, removed when the attempt is sent or the user restarts); on the next visit with nothing answered yet an info banner offers "Lanjutkan" / "Mulai dari awal" (read through `useSyncExternalStore`, server snapshot null, so no hydration mismatch).
- **Results** also show "Rekor beruntun: N benar" (best combo ≥ 3, not for an old result) and `DailyGoalNote` (daily goal bar, "Target harian tercapai!" when it was just reached, "dapat 1 pelindung streak") from `status` returned by `POST /api/quiz/[id]/attempt` (`awardXp` → `XpStatus`; only when XP was awarded).
- **Results** (2026-09-28, no mascot): a score card (small label "Hasil terakhir · tgl" / "Kuis selesai", percent ring, colored verdict Sudah kuat / Hampir kuat / Perlu diperkuat + one sentence, 3 stats Benar/Salah/Terbaik-or-XP), then **"Cara memperbaikinya"** (a numbered timeline, short text) = a lecturer-style improvement method:
  1. understand where the mistake is via the explanation;
  2. re-read the weak chapters (a list of numbered chapter rows + "N salah" + ›, not wrapping pills; other chapters are called "sudah kuat");
  3. test again with "Ulangi N soal yang salah" (practice round, not recorded);
  then an info box "Kerjakan ulang semua soal 1–2 hari lagi" + a link "Kerjakan ulang sekarang". All correct → make a new quiz / a harder level.
- A "Hasil per bab" bar was **rejected** ("pointless": 1 question per chapter became a 0/1 bar).
- **Explanations:** by default only the wrong ones (choice "Yang salah / Semua"); each question = "Soal n · Bab m" + a box Jawabanmu (red/green) vs Jawaban benar (green) + the explanation (not a list of 4 options).
- **A quiz that was already taken opens to its latest result** (`last` from the newest `QuizAttempt` in `[quizId]/page.tsx`: label "Hasil terakhir · tgl", stat "Terbaik" when taken > 1×) instead of going straight to a retake.
- Page header: "Kuis Pilihan Ganda" + "N soal · tingkat · bab" in one `max-w-2xl` column.

## Exam-style predictions of a material (`/materi/[id]/prediksi`, `PredictionPanel`; 2026-09-27)
**Practice answering like an exam**, not reading the key.
- `generatePredictions` (`study/predictions.ts`) builds 8 questions spread over the chapters (`chapter`), with Bloom thinking levels (`type`: memahami / menerapkan / menganalisis / mengevaluasi / menghitung, max 2 "memahami"), `likelihood`, `reason`, `hint`, `points` (rubric), `outline` (a "A → B → C" skeleton), stored through the driver.
- **Made fast** (the owner complained about waiting > 1 minute): through Groq (`fast: true`, Qwen with reasoning), sourced from the chapter notes, two chapter groups generated at the same time (`predictBatch`), and **sample answer A is not generated up front**: it is created the first time the key is opened (`predictionAnswer`, `POST .../predictions/[i]/answer`, then stored). Grading uses reasoning mode only for "menghitung" questions. While waiting: a seconds counter + a skeleton of question cards.
- **Per question:** progressive help Petunjuk → Kerangka → Kunci; the student writes an answer (min. 10 words) → `POST /api/materials/[id]/predictions/[i]/check` → `gradePrediction` (Qwen `think`, grades ideas not word similarity) → score + A/B/C equivalent, covered/not covered, lecturer advice; stored in `predictions.i.attempt`; `XP.essay` once per question when the score ≥ 60.
- **Top:** 3 method steps + progress (answered, average) + "Buat ulang soal" (with confirmation when answers exist). Old predictions (types konsep/analisis/…) still show. The shared `ScoreRing` is in `src/components/ScoreRing.tsx`.

## Ringkasan Kilat (`/materi/[id]/ringkasan`, menu "Ringkasan Kilat")
- Per chapter: key points, formulas, terms, ⚠️ traps + "Cek cepat sebelum ujian". Created automatically the first time it is opened (`cheatSheet` in `study/cheatsheet.ts`, Groq), stored in `Material.cheatSheet { hash, md }`; an "Perbarui" banner when the notes change; can be printed.

## From confused to understanding
- Wrong-answer explanations in the quiz have a button "Masih bingung? Tanya AI" → `/materi/[id]/tutor?tanya=…` (sent automatically through `initialQuestion` in `ChatBox`); same for "Perlu diluruskan" in Jelaskan Balik.
- The tutor prompt follows the same rules as the notes (real examples first, analogy only when it clarifies, no name greeting in every answer).

## Honest XP
- A quiz gives XP only for an improvement above the previous best score; a flashcard review gives XP only when the card was due; a finished chapter only for chapters with ≥ 50 words.

## Wrong answers → Flashcards
- The "Jadwalkan pengulangan" step in the quiz result (`POST /api/quiz/[id]/cards`; front = the question without options, back = key + explanation, no duplicates).
- The AI flashcard prompt is now a mix of "why/how", "what's the difference / example", and terms/formulas (not memorizing definitions).
