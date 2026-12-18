---
paths:
  - "src/app/**/dokumen/**"
  - "src/app/**/mindmap/**"
  - "src/app/**/istilah/**"
  - "src/components/MindMapView.tsx"
  - "src/components/mindmap/**"
  - "src/lib/mindmap*.ts"
  - "src/lib/pptx.ts"
  - "src/lib/office-viewer.ts"
  - "src/app/api/office/**"
  - "src/app/api/files/**"
---

# Materi: Dokumen, Mind Map & Istilah

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Labels in quotes are the literal Indonesian UI strings.

## Dokumen (`/materi/[id]/dokumen`, 2026-09-27, like pelajarin.ai)
- Left: cards of the source files (type, size, date; `?f=n`). Right: a viewer.
- **PDF** in an iframe.
- **DOCX & PPTX through the Microsoft Office viewer** (2026-09-28, like pelajarin.ai; the owner judged the built-in viewer "ugly"): iframe `view.officeapps.live.com/op/embed.aspx` fetches the file from a login-free, time-limited link `/api/office/<token>/<name>` (HMAC from `AUTH_SECRET`, valid 6–12 h, `src/lib/office-viewer.ts`). It needs a public address (`APP_URL` or the host header), so on localhost/LAN or for files > 10 MB it falls back to the built-in viewer:
  - **PPTX per slide** (`src/lib/pptx.ts` reads the slide XML with JSZip + @xmldom/xmldom: text, placeholders inherited from layout/master, groups, images, tables, backgrounds; `SlideViewer` 16:9 with `cqw` font sizes, ‹ ›, arrow keys, fullscreen; images via `/api/files/[id]/media?f=&p=`).
  - DOCX as pages (mammoth → iframe `sandbox=""`).
- Also shown: photos, recordings (audio, old materials), TXT/MD. **YouTube** materials show the video (youtube-nocookie embed) + transcript + "Buka di YouTube". Pasted-text materials show their text. Buttons: open in a new tab, download.

## Mind Map (`/materi/[id]/mindmap`, `MindMapPanel`, 2026-09-27)
The owner asked for "better than pelajarin.ai" and responsive on every device.
- **Tabs (pills):** **Ringkasan** (all chapters in one map, shown instantly without AI from the notes' `###` subheadings via `outlineTree` / `overviewTree` in `src/lib/mindmap.ts`) + one tab per chapter (`?bab=n`).
- **Generation:** the chapter map is made by AI from the **chapter notes** (not the source file) when its tab is opened (`chapterMindMap` in `src/lib/study/mind-map.ts`, Qwen with reasoning + second Qwen model as fallback, `POST /api/materials/[id]/mindmap`). Stored in model `MindMap` per chapter with a `hash` of the chapter content: if the notes change → banner "Perbarui mind map". The next chapter is prepared in the background (only 1). If AI fails → a map from the subheadings + "Coba lagi".
- **Viewer** `src/components/MindMapView.tsx` (SVG; state/interaction hook in `src/components/mindmap/useMindMap.ts`, canvas in `MindMapCanvas.tsx`, detail card in `MindMapInfoCard.tsx`, helper in `model.ts`; layout and PNG export in `src/lib/mindmap-layout.ts`; `.mm-*` styles in `globals.css`):
  - Orange 3D root, main branches in alternating colors (info/success/sun/primary), curved lines.
  - In a wide frame (desktop / landscape tablet) main branches are split to the **left and right of the root** so the map doesn't shrink (the owner complained the Ringkasan map opened at 45% zoom). Initial zoom at least 60% desktop / 72% phone; the rest can be panned.
  - **Nodes can be dragged and arranged by the user** (owner: "make it movable, arrange it myself"): mouse = drag a node; touch = hold ≈0.35 s then move; its branch follows. Saved per device in `localStorage` `mhs_mindmap:*`; the ↶ button restores the original layout.
  - Drag the background / one finger = pan; scroll / pinch / slider = zoom; click a node = explanation card (`note`) + highlight its path; the round button at a node's edge = collapse/expand (the number = hidden nodes); arrow keys navigate; fullscreen (CSS fallback for iPhone); PNG download.
  - The deepest branches auto-collapse when there are too many (fewer on phones).
- The **Latihan** mode (guess node content) was **removed** 2026-09-27: it overlaps Flashcards/Quiz; Mind Map is only for the big picture.
- **Daftar** view = a nested outline for reading on a phone.
- **Phone/tablet (< 1024px):** the page becomes full-screen app-like (`.mm-page` fixed like Chat; the page doesn't scroll; the owner complained tabs and map were hard to use on a phone). Compact header (title + "← Materi"; chapter picker ‹ [chapter ▾] › that opens a bottom sheet list; Peta/Daftar); the map fills the remaining screen.
- **Desktop** also fits one screen without scrolling (`.mm-page` is `100dvh − 72px` = minus the content padding; the page header is inside the panel; the Daftar view still scrolls normally).
- The "Pilih bab" popup uses the portal `#app-overlays`, because on phones `.mm-page` has its own layer (z-20) and a popup inside it would lose to the app's menu button.
- On narrow screens nodes use `COMPACT_SPECS` (bigger font, slimmer boxes) and initially only the main branches show; on touch screens tapping a node = open its branch + center the view there.

## Istilah (`/materi/[id]/istilah`, `TermsPanel`, 2026-09-27)
Focus on **understanding, not memorizing** (a "Hafalan" mode was rejected: "too forced memorization").
- One column `max-w-3xl`, search + highlight, grouped by letter.
- Each term: its meaning + a "Pahami lebih dalam" button → the original sentence in the notes (context, computed on the server), a simple explanation, a real example, why it matters, what is often confused with it (AI `termInsight` in `study/terms.ts`, `POST /api/materials/[id]/terms`, stored in model `TermInsight`), related terms (jump & highlight), a "Bab n" link.
