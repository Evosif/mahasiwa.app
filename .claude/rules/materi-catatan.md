---
paths:
  - "src/app/**/materi/*/page.tsx"
  - "src/app/**/materi/*/bab/**"
  - "src/app/**/materi/*/tutor/**"
  - "src/app/b/**"
  - "src/app/api/materials/**"
  - "src/app/api/chat/**"
  - "src/components/ChatBox.tsx"
  - "src/components/useChatThreads.ts"
  - "src/components/NewMaterial.tsx"
  - "src/lib/chapters.ts"
  - "src/lib/share.ts"
  - "src/lib/youtube*.ts"
---

# Materi: notes, chapters & chat

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Labels in quotes are the literal Indonesian UI strings.

## Material page (`/materi/[id]`)
Mimics pelajarin.ai.
- **Top:** back to Dashboard, badge (course + chapter count + date), title with edit/delete buttons, intro paragraph.
- **Action pills** (same order as the Materi menu): Mind Map, Istilah, Chat, Flashcards [badge = due cards], Kuis, Soal Ujian, Ringkasan, Dokumen, Ekspor PDF [hidden on phones because each chapter has it]. Icons share the text color (`text-ink`, white in dark mode; orange icons were rejected).
- **Layout by device:** on tablet/desktop the pills wrap onto several rows. On phones: a 4-column grid of icon tiles + short labels (a single scrolling row was rejected as hard to use; rows of pills were rejected because they covered the chapter list). On phones the title is 22px and the intro is cut to 2 lines + "Selengkapnya" (`LeadText`), then the **chapter list (Bab)**.
- The summary is **not** shown in full; a chapter = a `##` heading of the summary (`splitChapters` / `joinChapters` in `src/lib/chapters.ts`).
- All chapters are **free**: do not add crown/lock "Pro" icons.

## Editing the chapter list (2026-09-27, like pelajarin.ai)
- The "Ubah" button in the header of the chapter list (`ChapterList.tsx`) → every row gets a ⋯ drag handle (mouse & touch via pointer events; ↑/↓ on keyboard), the title can be typed directly, a delete icon (with confirmation), "+ Tambah bab" (empty chapter at the end), "✓ Selesai".
- Each change is saved immediately, in order, to `PUT /api/materials/[id]/chapters` (`{ chapters: [{ from, title }] }`). That also moves chapter-numbered data (`readChapters`, `share.chapters`, model `MindMap`) and replaces the old title in `Flashcard.topic` and `predictions.chapter`.

## Sharing notes (2026-09-27)
- A share icon next to edit/delete in the material title → `ShareDialog.tsx` ("Bagikan Catatan": tick Catatan / each chapter / Flashcards; the link icon = copy that part's link and share it at the same time; "N kali dilihat"; "Bagikan tautan" uses `navigator.share` on phones).
- Data in `Material.share` (`token`, `chapters`, `flashcards`, `views`; `GET/PATCH /api/materials/[id]/share`; the token is created when the popup is first opened).
- Public no-login pages in `src/app/b/[token]/` (summary, `bab/[n]`, `flashcard`; read-only, `noindex`; `/b/` is allowed in `src/proxy.ts`; helper `src/lib/share.ts`). The owner's own visits are not counted.

## Chapter page (`/materi/[id]/bab/[n]`)
Editable notes, like pelajarin.ai.
- **Editor:** big title, a **single-row** toolbar (`ChapterEditor`, TipTap): Biasa/Judul/Subjudul, Format [highlight, clear format, text size], B I U S code, bullets/numbers/checklist, quote, code block, rule, link, table, **fx** LaTeX formula. The AI toolbar button "Tulis ulang bab" was **removed** at the owner's request 2026-09-27; don't add it back.
- **Saving:** autosaves as Markdown to `PATCH /api/materials/[id]/chapters/[i]` (headings limited to `###`/`####` because `##` separates chapters). `POST` to the same route (rewrite the chapter with AI) is currently not used by the editor UI (it is used by "Revise with AI" and the report-and-fix flow, see below).
- **Tanya AI panel** on the right (`ChapterChat`: docked at screens ≥ 1280px via `.chat-dock`, full screen on phone/tablet; "Bab ini"/"Semua bab" is sent as `chapter` to `/api/chat`). `ChapterChat` and `TutorChat` share thread/message state via `useChatThreads` (`src/components/useChatThreads.ts`).
- The tutor conversation title is AI-generated from the first question (`chatTitle` in `study/chat.ts`, saved before the stream closes; the client fetches it via `onReplied` → `GET /api/chat/[id]`).
- On touch screens the editor starts in read mode ("Ubah catatan").
- **Marked as done automatically** once the end of the chapter has been visible for ≈ 4 seconds (`Material.readChapters`, +2 XP once per chapter, also keeps the streak). **Only chapters that exist and have ≥ `MIN_READ_WORDS` (50) words** count (`isReadable` in `chapters.ts`, also checked on the server in `PATCH /api/materials/[id]`), so an empty chapter from "+ Tambah bab" isn't instantly ticked or rewarded.
- The chapter list header shows only the "Ubah" button (no progress text). The progress bar was removed (2026-09-28); the "x/n selesai"/"✓ Semua selesai" counter, the "Mulai"/"Lanjut" badge, and the per-card green "Sudah dibaca" check were removed (2026-10-08, owner: reading progress isn't an achievement to display — the badge also looked buggy because a chapter only counts as read after its end is visible ≈ 4 s). A chapter card shows only the number, title, and chevron ("Kosong" for empty chapters). `readChapters` tracking itself stays (XP/streak, Profil stats, "Sudah dibaca" in the quiz chapter list).
- The title of the open chapter appears in the sidebar under "Bab" (`src/lib/current-chapter.ts`).

## Chat page of a material (`/materi/[id]/tutor`, `TutorChat`)
Mimics pelajarin.ai.
- Fills the area right of the sidebar (`.chat-page`, fixed); left column "+ Chat Baru" + history by time (7/30 days, delete per conversation); right side choice "Semua bab"/one chapter, then "Tanya AI tentang catatanmu" with the question box in the middle (`ChatBox variant="panel"`). On phones the history becomes a dropdown next to the ☰ button.
- **Mascot** above that title: full-body (`src/components/Mascot.tsx`, inline SVG; its head is **identical to logo v6**, with a taller body + belly, arms, legs; `.mascot-*` in `globals.css`): floats, blinks, glances, waves, tassel sways; looks down while the question box is being typed in (the logo = the head only).
- The AI answer avatar in all chats = the **mascot face without the hat** (`MascotFace`: orange circle, sparkling eyes, blushing cheeks, smiling mouth; so studying feels relaxed, not tense). The newest answer appears bouncing, blinking, sometimes tilting its head; while the AI thinks its eyes look up; while it writes, its mouth "talks".
- **Rejected** (2026-09-28): the whole mascot head ("same as the logo, not creative") and the eyes alone ("weird"), also in the Tanya AI panel of the chapter page.

## "Jelaskan dengan kata-katamu" (REMOVED 2026-10-12, owner: "terlalu generik")
- The Feynman card at the end of every chapter (`ExplainBack.tsx`), its API (`POST .../chapters/[n]/explain`), `explainFeedback` in `study.ts`, `XP.explain`, and `Material.explainedChapters` are gone. Backup: `backup/jelaskan-kata-sendiri/`. Old `explainedChapters` data and `jelaskan` events stay in the DB (admin label ends with "(lama)"). Do not bring it back.

## Notion-style selection menu in chapter notes (`SelectionMenu.tsx`, TipTap BubbleMenu from `@tiptap/react/menus`)
Added 2026-09-27; extended 2026-09-28 because the owner wanted an editor "like Notion, all in one".
- A solid panel `z-40` that moves below the selection when it would overlap the toolbar (`flip` padding computed from `[data-note-toolbar]`; it used to be covered by the toolbar).
- **Desktop:** Tanya AI, Ubah dengan AI, "Ubah jadi" (block type), B I U S code highlight, link. **Touch screens:** only the AI actions (formatting is in the keyboard bar). In read mode (touch) only Tanya AI. On phones the menu appears below the selection.
- Selecting text → **Tanya AI** (event `mhs:ask-ai` in `src/lib/note-events.ts` → the `ChapterChat` panel opens with context "Bab ini" and the question is sent via the `ask` prop of `ChatBox`) and **Ubah dengan AI** (Perjelas, Sederhanakan, Tambah contoh, Lengkapi, Ringkas, Periksa kebenaran, or a custom command → `POST /api/materials/[id]/chapters/[n]/revise` → `reviseSelection` in `study/notes.ts` (Qwen) → a proposal popup: "Ganti bagian ini" / "Sisipkan di bawah").
- Answers in the chapter's Chat AI panel have an **"Tambahkan ke catatan"** button (event `mhs:insert-note` → inserted at the end of the notes, autosaved).
- A tip shows once (`mhs_tip_seleksi`).
- At the end of the notes: **Revisi dengan AI** (`ReviseChapter.tsx`, the whole chapter per the choice/command → `rewriteChapter(..., feedback)`) and **Laporkan kesalahan**. Both are **not** in the toolbar (the toolbar button "Tulis ulang bab" stays absent).

## "/" menu & phone keyboard bar (2026-09-28, like Notion)
- Typing `/` at the start of a line / after a space opens a block menu (`SlashMenu.tsx`, `@tiptap/suggestion`, window events `mhs:slash-*`; shared block list in `blocks.tsx`: Teks, Judul, Subjudul, bullet/number/task lists, quote, code block, rule, table, formula, Tanya AI → event `mhs:open-chat`). Placeholder on an empty line: "Ketik / untuk menu".
- On touch screens, while typing, a **bar above the keyboard** appears (`KeyboardBar.tsx`, position from `visualViewport`): + (block grid), Tanya AI, B I U S code highlight, list, link, formula, undo/redo, close keyboard. The floating Chat AI button is hidden while the bar shows (`body[data-note-bar]`). The top toolbar on touch screens has only "Ubah catatan/Selesai" + Format.
- A "compact mode for screens < 768px" + a short bar (＋/Aa) was **rejected** by the owner ("made it much worse", 2026-09-28).

## "Materi Baru" popup (`src/components/NewMaterial.tsx`, mimics pelajarin.ai)
Steps: choose a source → **Pilih Materi** → **Atur Catatan** → **Memproses Catatan**.
- **Redesign 2026-12-18 v4 — memilih lewat kartu, bukan formulir (waiting for review):** popup "Materi Baru" — judul + **ikon flat `book` di kiri judul** (`Modal icon`). **Tanpa banner teks pembuka & tanpa ilustrasi maskot** (owner menghapus "Mau dibuatkan catatan dari apa? / Ketuk salah satu, sisanya kami bantu." dan Maha di popup). Konten langsung: **tiga baris sumber selebar popup** (`SOURCES`, `space-y-2.5`, `rounded-2xl border-2 border-line bg-paper px-3.5 py-3`, hover `border-primary/60 hover:bg-card`): chip ikon `size-11 rounded-xl` berwarna (**File** `bg-info-soft` `doc`, **YouTube** `bg-danger-soft` `video`, **Teks** `bg-sun-soft` `text`; `FlatIcon size-7`), judul 15px bold + satu baris deskripsi 13px muted, panah `ChevronRight` di kanan. Bukan tiga kotak sempit — proporsinya sama di HP & desktop: lega, seragam dengan field popup, tidak terasa murah. Kartu diketuk → tampilan sumber itu (fade): header `[ikon bundar + label] … "‹ Ganti sumber"`, lalu **hanya** kolom sumber itu — File: dropzone **tanpa latar warna** (`border-2 border-dashed border-line`, hover `border-primary/60`), `FlatIcon upload size-10`, teks singkat "Tarik atau klik untuk memilih file" (HP: "Ketuk untuk memilih file") + "PDF, DOCX, PPTX, TXT, foto · maks 5 file" (atau baris file `doc`/`photo`, "Tambah file", "n dari 5 file · size"); YouTube: `popupField` url input (valid → thumbnail + judul, belum lengkap → hint muted); Teks: textarea auto-grow (hint "Teksnya masih pendek — tambahkan sedikit lagi (n/100)" → ✓ hijau "Siap dibuat (n karakter)"). Di bawah: **"Masuk ke mata kuliah"** dengan `CourseChips` (chip pil, "+ Mata kuliah baru" putus-putus → kolom; batal memulihkan chip sebelumnya) — auto via `src/lib/last-course.ts` (halaman MK → terakhir dipakai → satu-satunya), "bisa diubah nanti", diingat saat membuat. **Tanpa pemilih mode**: panjang, gaya & bahasa ikut profil onboarding (`defaults.mode/tone/language`; API tetap menerima `mode`). State memproses: `MahaFlat` dalam lingkaran `bg-primary-soft` (khusus loading di dalam popup) + bar unggah 16px `--flat-orange` → spinner + kalimat tenang ("Santai saja, biasanya 1–2 menit. Halaman materi terbuka otomatis begitu selesai."); judul berubah ("Mengunggah materi" / "Mengambil transkrip video" / "Menyusun catatan"). Tanpa `*` merah; baris file `fade-up`. Help Center (`help.ts`, "Membuat materi pertama", "YouTube", "Format file", "Panjang & gaya catatanmu") disesuaikan.
- **Sources:** Dokumen, Foto, **YouTube**, Teks. The Rekaman Kuliah card was replaced by YouTube at the owner's request (2026-09-28).
  - **YouTube:** paste a link (watch/youtu.be/shorts/live; `youtubeId` in `src/lib/youtube.ts`; thumbnail + **video title** preview — `GET /api/youtube/preview` fetches YouTube's public oEmbed, no API key; falls back to the label "Video YouTube" while loading or if the video is private/deleted, 2026-10-08 owner request "harusnya video youtube ganti dengan judul") → the server fetches the video's **subtitle transcript** through `youtubeTranscript` in `src/lib/youtube-transcript.ts` (uploader-made id/en subtitles preferred, then auto subtitles; no API key: InnerTube ANDROID client like youtube-transcript-api; it can break if YouTube changes). Form field `youtube` in `POST /api/materials`; video info in `Material.youtube` (`videoId`, `title`, `channel`, `seconds`, `lang`, `auto`); transcript in `Material.text`. A video without subtitles is rejected with a suggestion to use Tempel Teks; on failure the popup returns to the link field.
  - Audio-recording upload is no longer in the popup, but its server support (`transcribe()` Groq Whisper in `extractText`, `MAX_AUDIO_MB`) is intentionally kept.
- **Pilih Materi:** drag/click, max `MAX_UPLOAD_FILES` = 5 files × 100 MB, merged into **one** material (`Material.files`).
- **Atur Catatan:** course is **required** (`CourseSelect required size="lg"`), mode Kilat/Standar/Lengkap. Writing style & language dropdowns were **removed from the UI (owner: useless, 2026-10-15)** — the client still sends profile defaults (`tone`, `language`) from `/api/materials/options`, and the API still accepts them. Stored in `Material.noteSettings`; prompts in `src/lib/note-settings.ts`.
- **Memproses Catatan:** upload progress via `upload()` XHR in `src/lib/fetcher.ts`.
- The material title is made by AI from its content (`processMaterial(id, { autoTitle: true })`). The Dokumen page shows each file (`?f=n`, `/api/files/[id]?f=n`).
