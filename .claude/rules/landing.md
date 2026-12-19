---
paths:
  - "src/app/page.tsx"
  - "src/components/landing/**"
  - "src/components/AuthForm.tsx"
  - "src/app/opengraph-image.tsx"
---

# Landing page (/)

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Labels in quotes are the literal Indonesian UI/copy strings. The owner's reactions are quoted in translation; they explain *why* things were rejected, so don't repeat them.

## Overview
- **Page:** `/` (`src/app/page.tsx`). Main message: **"Pahami materi kuliahmu, bukan sekadar hafal."** (same as the preview image `opengraph-image.tsx`) + "siap UTS/UAS".
- **Earlier versions + how to restore** (in `backup/`): `landing-v8/` (2026-12-19, pop-up book hero + cloud-edged exam block, rejected), `landing-v7/` (2026-12-19, Duolingo style with the old v6 mascot, before redesign v8), `landing-v1/` (2026-09-29), `landing-v2/` (2026-10-02), `landing-v3/` (2026-10-03, 8 sections before it was condensed), `landing-v4/` (2026-10-04, hero before filling one screen + standing `read` mascot), `landing-v5/` (2026-10-04, left-right hero one screen tall: `sit` mascot on a pile of books), `landing-v6/` (2026-10-04, centered hero + app-look mockup `HeroPreview`, before the Duolingo style).
- **No app mockups** since 2026-10-04 (`Mocks.tsx` and `Showcase.tsx` were deleted; they are in `backup/landing-v6/`): the owner judged the mock cards "very ugly" and the section using them "different from the rest". Images on the landing page are only the illustrations in `Art.tsx`.

## Redesign v9 (2026-12-19): poster style
v8 (below) was rejected within the hour: "jelek, kamu terlalu fokus buat improve yang lama, malah mengabaikan referensiku yang lain, malah fokus ke Duolingo", and "garis stroke di antara section itu terlalu sama dengan Duolingo" (the format strip with lines above and below; the scalloped clouds were also Duolingo-only). Lesson: **use the whole moodboard, not just the closest reference, and rebuild the layout instead of re-skinning the old one.** v9 takes its DNA from the mood-tracker screens (huge flat character head on a solid color, heavy uppercase type, pill chips), the black cat on yellow (one bold character filling the frame), the character sheets (the same character in different poses across the page), and the recap pages (colored bento cards). Backup of v8: `backup/landing-v8/`.
- **No lines or cloud edges between sections.** Rhythm = big rounded color **panels** (`rounded-[32px] sm:rounded-[44px]`, `max-w-[1320px]`, page margins `px-3 sm:px-5 lg:px-8`) separated by white space.
- **Hero = orange panel** (`--primary-solid`): uppercase heavy title (`.poster-title`, Rubik 800, 30/42/46px; "PAHAMI" in `--flat-amber`), paragraph, the two stacked buttons (white `hero-cta` "Mulai Belajar Gratis" + white outline "Saya sudah punya akun"), and the **format chips** (rounded pills `bg-black/15` with a white circle holding the `FormatBadge`) replacing the lined strip. Giant Maha close-up in the bottom-right corner (`HeroMaha`, `MahaRig pose="wave"`, scene `hello`: the cap peeks, the huge eyes rise, then it jumps to size and waves).
- **"Cara kerjanya" = three pastel bento tiles** (`--sun-soft` / `--info-soft` / `--success-soft` with a 2px `--flat-*` border, ink text): big colored numbers 01 02 03, uppercase titles "Upload materi", "Pahami per bab", "Latihan & ulangi", one line each; art `UploadArt` (Maha `folder` + floating format badges), `UnderstandArt` (chapter cards + mind map), `PracticeArt` (flashcards + quiz card) in `TileArt.tsx`.
- **Poster "Siap UTS & UAS" = navy panel** (`--maha-cap`, the cap color): white uppercase title with amber "UTS & UAS", the description and the honest note "bukan bocoran soal"; `ExamCards` (PDF sheet, amber "?" card, quiz card) floating at `xl`; giant Maha `exam` rising from the panel's bottom edge (`ExamMaha`, scene `pop`).
- **Poster "AI yang kenal cara belajarmu" = green panel** (`--success-solid`, white text 5:1): giant Maha **head** (`HeadMaha`, `MahaFigure headOnly level`, scene `pop`) rising from the bottom-left; text on the right; **pill chips** of real Kenalan answers ("Teknik & IT", "Semester 3–4", "Langkah demi langkah" highlighted amber, "Contoh sehari-hari", "Santai kayak teman", "Pilihan ganda").
- **Eyes follow the cursor** on every giant Maha (new rig API `lookAt(x, y)` + `useMahaRig(..., { follow })`, fine pointers only, active after the entrance; tested). Phones: `stillOnPhone` = final pose.
- Section anchors: `#cara-kerja` (tiles), `#ujian` (navy poster), `#fitur` (green poster), `#faq`. FAQ (two columns), the closing CTA (uppercase), the orange closing dip with Maha v7 and the footer are kept. Copy stays promise-free (see v8).
- Panel text contrast checked: white on `--primary-solid` 4.97:1, on `--maha-cap` 15.5:1, on `--success-solid` 5.0:1 (`--flat-blue-deep` 4.36:1 was not used behind small text).
- Verified with headless Chrome at 1280 / 1024 / 768 / 390 px, hero entrance frames, and both posters after their entrances. At `lg` (1024–1279) the green poster's head is smaller (`lg:w-[360px]`, `xl:w-[440px]`) and its text column narrower (`lg:max-w-[36rem]`, `xl:max-w-[40rem]`): at 440px the ear and tassel ran under the title at 1024.

## Redesign v8 (2026-12-19, rejected the same day; history): Maha v7, judul Rubik, buku pop-up, blok awan
Owner request: redesign the landing "with the new Maha, new animation/rigging allowed", references = Duolingo app screens (a character in a bright sky whose **layered scalloped clouds** step down into a solid color block with a centered title + one white button) and a Korean year-end recap page (solid color sections joined by cloud edges, tilted cards scattered, numbers as hero), Duolingo.com only as mood. Plus: "Duolingo punya font khusus buat headernya, tidak pake font rounded itu full" and **"jangan banyak promise"** (promise-heavy landings look like scam sites). Backup of the previous version: `backup/landing-v7/`.
- **Font:** headings (`h1`–`h3` under `.landing-type`) use **Rubik 800** (`next/font/google` in `page.tsx`, variable `--font-landing-face`, loaded only on `/`; `.font-landing` for SVG text). Chosen after rendering Quicksand, Nunito 900, Rubik 800, Baloo 2, Gabarito, Paytone One, Lilita One, Bricolage, Figtree, Fredoka side by side: Duolingo's Feather Bold is paid; Rubik is the closest free match (heavy, slightly softened corners, not fully rounded like Quicksand/Fredoka/Nunito). The app keeps Quicksand; the logo wordmark is unchanged. Sizes unchanged (hero 30/34px, section titles 28/34/38/42px); `font-bold` removed from those headings (the font sets 800).
- **Hero** (`HeroScene.tsx`, client): a **pop-up book**. An open navy book (`--maha-cap` cover, white pages) at the bottom; Maha v7 (`wave`, scale 1.28) rises out of the book's spine and waves, clipped so the pages cover its lower body (it stands *in* the book). Rig scene **`book`** (`src/lib/maha-rig.ts`, tested): rise like `pop`, arm swings up from behind the belly, two waves, blink, calm idle. Four study objects fly out of the book (`.hero-fly`, translate from the book center + fade, 0.75 s, staggered 0.30/0.42/0.55/0.68 s) and then stay still: PDF sheet & multiple-choice card left, mind-map board & flashcard pair right. They start together with the rig via `data-play` on the SVG (set by `useMahaRig`); before that they are hidden. Phones (< 640px): `stillOnPhone` = final pose, no motion (the owner's older rule that landing mascots are still on phones); "Kurangi animasi" = final pose. Text column, two stacked buttons, labels: unchanged.
- **Feature illustrations** (`Scenes.tsx` server components + `SceneParts.tsx` parts; flat cards with a thin 3D lip, colors from `--flat-*` / `--maha-*` tokens; no sample text except "PDF", "?", chapter numbers): (1) "Upload materi, jadi catatan per bab" = PDF sheet + Maha `folder` + three numbered chapter cards (orange/blue/green) scattered; (2) "Belajar aktif, bukan cuma baca ulang" = three big tilted flashcards (green check, blue lines, amber "?") + a quiz card with the green correct answer (recap-page "scattered cards"); (4) "AI yang kenal cara belajarmu" = three preference cards like Profil's (flat icons `cap`, `target`, `chat`) with colored answer pills (grey-only cards looked dull).
- **Color moment = "Siap UTS & UAS"** (`#ujian`): `CloudEdge` (`Clouds.tsx`, fixed-scale scalloped SVG, `xMidYMax slice`, `--s` 0.55/0.75/0.9) steps from the white page through `--primary-soft` → `--flat-orange` → the `--primary-solid` block; white title/text inside; Maha `exam` (`MahaRig`, scene `pop`, starts when scrolled into view) rises from behind **white clouds** at the block's bottom (`CloudEdge bg="transparent"` pulled up `-mt-[calc(118px*var(--s))]`, z-10) that cover only its lower belly. The other sections stay white. Same shape as the other features (title + paragraph + illustration).
- **Closing:** the concave orange dip and its objects are unchanged; the old `greet` mascot was replaced by Maha v7 (`MahaFlat pose="wave"`, waves once).
- **Copy without promises:** removed "Biasanya selesai dalam 1–2 menit", "siap dalam hitungan menit" (closing + FAQ "Bagaimana cara mulainya?"), "melatihmu sampai siap UTS dan UAS" (hero + FAQ "Apa itu"), and "menjelaskan materi dengan kata-katamu sendiri" (that feature was removed on 2026-10-12, so it was a false claim). Title 1 is now "Upload materi, jadi catatan per bab" ("langsung" removed). Describe what the app does; never promise time, grades, or outcomes; never claim a feature that is not in the app.
- Removed: the old `Art` scenes and helpers (`hero`/`notes`/`active`/`exam`/`personal` with `Mascot` v6) and the `.landing-art` phone rule. `Art.tsx` now only holds `FormatBadge` (also used by Dashboard material cards) and `ClosingScene`.
- Verified with headless Chrome at 1280 / 1024 / 768 / 390 px, including slowed-down frames of the hero entrance and the exam block after its entrance.

## Always light theme (2026-10-04)
- Owner: the dark theme on the landing is "ugly", "I prefer the light theme because the design is clearly visible" (the white-sheet illustrations in `Art.tsx` were drawn for a white background; title, buttons, and the closing block, all orange, feel heavy on navy).
- **Only `/`** is locked to light even if the user picks Dark. Every other page (Masuk, Daftar, Lupa/Reset sandi, Bantuan, legal, the app) follows the user's theme.
- **Rejected 2026-10-04:** locking Masuk & Daftar to light too ("why doesn't it follow the automatic theme here, looks like an identity crisis of my product, this is dangerous"). Do not lock other pages; if an illustration doesn't fit dark mode, make its colors follow the theme (`--art-*`).
- **How:** `data-theme-lock="light"` on `<html>`, read by `__mhsApplyDisplay`; set by the `src/app/layout.tsx` script when `/` loads (before paint, no flicker) and by `LightOnly` (`src/components/landing/LightOnly.tsx`, `useLayoutEffect`, removed when leaving the landing) when navigating without a reload.
- The theme button in the landing header was removed (the dark rule `.landing-glass` stays for the Help Center). Do not create a dark landing version or put the theme button back unless asked.

## Masuk & Daftar (2026-10-04, `src/components/AuthForm.tsx`)
- Owner: "make login / register match the landing page theme, maybe more attractive". The final result has **no illustration and no mascot**: the old orange panel on the right (two translucent white circles + an icon feature list) was removed. On desktop (`lg`) the logo sits where the landing header's logo sits (row 82px, `max-w-[110rem] lg:px-16`), the form is centered on the page (`lg:max-w-[25rem]`), the title is centered with one orange word ("Selamat datang **kembali!**", "Buat akun **gratis**").
- **Phone & tablet = the old look exactly** (logo, one left-aligned form column). A version with the mascot above a centered title on phones was rejected: "mobile doesn't need to change".
- Fields & buttons are the standard components (`Input`, `Button`, `GoogleButton`) at every size. **Follows the user's theme** (see "Always light theme").
- Text, flow, and form links were not changed. The Daftar form must still fit one laptop screen. `/lupa-sandi` and `/reset-sandi` (`AuthCard`) were not changed.
- **Illustration history, do not repeat:** a hero layout (`Art` illustration left, form right) was tried; six Masuk illustrations were rejected one after another (details in `maskot-logo.md`); the owner then chose "remove the illustration" for Masuk and pointed at Daftar "which still has a mascot", so the Daftar illustration (`raise` mascot + student card) was removed too. The scenes `login` / `register`, extra poses, and the `--art-*` variables were deleted from the code. **Do not add illustrations or mascots to these two pages unless asked.**

## Redesign v3 (2026-10-02), owner: "our landing page is still slop"
Removed because they felt like an AI template, do not bring back: a pill badge above the title, the highlighter swipe `.hero-mark`, the blurred glow `.hero-glow`, a checklist below the button, a mock material page with two floating stat cards ("Kuis 9/10", "Streak 7 hari"), small uppercase labels (eyebrows) above each section title, and divider lines between sections.

## Header (`src/components/landing/LandingNav.tsx`, client)
**Copies pelajarin.ai exactly** (the owner sent 2 of their screenshots, 2026-10-02).
- **Shape:** at the very top a **transparent full-width bar** (row 82px, `max-w-[110rem]`, `lg:px-16`). After scrolling (> 12px) it **shrinks smoothly in 0.35 s** (transition on max-width/height/margin/padding) into a **glass capsule** in the middle: white 70% + `blur(24px)`, no saturate (the owner asked for "slightly transparent like pelajarin.ai"; a plain opaque white capsule was rejected 2026-10-02), ≈ 60rem × 62px, 28px from the top edge (`sm:mt-7`), `pl-6 pr-[9.5px]`. Phone: 58px, 10px from the edge, `pl-[14px] pr-[7.5px]`. Thin border, soft shadow. Dark: `--raised` 72% (only visible in the Help Center; the landing is always light).
- **Glass implementation:** a separate element `.landing-glass` with a **fixed** size (the capsule's final size) that only fades in + shrinks from `scale(1.04)`; only the content (`.landing-nav`, no background) shrinks. Section links stay centered (left & right `flex-1`) so they don't shift.
- **Logo** `<Logo />` (30px head + Quicksand semibold wordmark 17.5px; 15.75px felt "small", 20px and 23px "too big").
- **Button:** 38px + a 3px 3D base, `mb-[3px]` so the button with its base is exactly centered; the distance from the button to the right edge = to the top/bottom edge (the owner said the Dashboard button looked "not neat" when a 37.5px button + 4px base looked low and far from the right edge). The touch area is 44px via `after:-inset-[3px]`, not by enlarging the button.
- **One button only** like pelajarin.ai (2026-10-03; owner: "better just one?" for an outlined "Masuk" + "Daftar Gratis"): not signed in = an orange 3D "Masuk"; signed in = "Dashboard" (no arrow icon, see the last section). Signing up happens through the big hero button; the Masuk page has Google & a Daftar link. The right side is only that button (the theme button was removed 2026-10-04 because the landing is always light).
- **This component is also the Help Center header** (`HelpHeader` calls it with props `links`, `home`, and `theme` = the theme button, shown from 360px, or 400px when signed in). Any change here also changes the help header.
- The header **must be `flow-root`** (otherwise the capsule's top margin "leaks" into the sticky header and the capsule sticks to the top edge).
- **Never put `backdrop-filter` on an element whose size is transitioned** (leftover outline of the old shape in Chrome); blur only on the fixed-size `.landing-glass`.
- **No hamburger on phones** (owner: "just the button is enough"): logo + one button at every width (fits 320px). `cn()` is only clsx, so the button's display classes are written per use.
- **Rejected 2026-10-04** (two attempts, both reverted; the capsule stays ≈ 60rem even though the page content is now wider): widening the capsule to the content width 69.5rem ("weird"); a Duolingo-style plain bar instead of a capsule, full-width `bg-card` + a 2px bottom line on scroll + `max-w-6xl` content ("put it back, ugly"). Do not propose changing the header's shape or width again.
- **Rejected 2026-10-02:** a full-width bar with a bottom line on scroll ("so outdated"); a capsule that is active from the very top or narrow at the top ("chaotic"); a hamburger on phones; fade-down entrance ("ugly animation"); blur + saturate glass ("harsh"); a capsule stuck to the top edge.

## Condensed 2026-10-03 (owner wanted a shorter/minimalist landing)
- **8 → 6 sections.** Removed: the student-complaints-as-conversation section (overlapped the feature showcase; its title was reused for "Cara kerja"), the "Biar rajin" board (Streak / Focus Timer / Leaderboard / Countdown; only supporting features), and 3 FAQs (cheating, processing time, majors). **Do not add new sections unless asked.**
- **Backgrounds stay like the approved version** ("overall already good"): hero & Cara kerja white (Cara kerja `pt-4 sm:pt-8`; the space above it comes from the hero's bottom padding), Fitur paper, Ujian white, Semua jurusan paper, FAQ/CTA/footer white.
- **Rejected 2026-10-03, do not repeat:** grey hero ("why is the background grey at the start"); flipping the alternation so Cara kerja/Ujian/FAQ are grey ("white grey white grey, unclear", the CTA box stuck to the FAQ band); all white without bands ("became ugly"); a cream/light-orange band or frame `--warm` #fff7f0 ("worse, put it back").
- The Cara kerja title uses `SectionHead wide` (max-w-3xl) so it fits one line on desktop.

## Duolingo style (v7, late night 2026-10-04)
Owner: the centered hero was "very ugly on desktop, especially that Pengantar Ekonomi card", then asked for a landing page "that becomes a startup like Duolingo" (sending a screenshot of Duolingo's front page). **Only the structure is imitated**; the words stay our own.

**1. Hero** (`max-w-6xl`, two columns)
- Illustration on the left (`<Art name="hero">`, max 440px); on the right a **centered** title 30/34px + paragraph + two **stacked** buttons 330px wide ("Mulai Belajar, Gratis" orange 3D, "Saya sudah punya akun" outlined; text only), shown in both states (see "Same for signed-in and signed-out").
- Desktop height `min(100dvh − 152px, 640px)` so the format strip sits exactly at the bottom edge of the first screen. Phone: a 260px illustration on top, then the text; the hero paragraph is the short version (`sm:hidden` variant).

**2. Format strip** (lines above and below)
- `FORMATS`: PDF, Word, PowerPoint, Foto catatan, YouTube, Teks. Phone: 3 per row, short labels, `grid w-fit grid-cols-[repeat(3,auto)]` left-aligned so the badges line up per column.
- Icons are **flat, fully colored badges** `FormatBadge` (`Art.tsx`: a white sheet with a red "PDF" label, a blue "W" tile, an orange "P" tile, a small sky-and-mountain picture, a red tile with a white play button, a lined sheet; with a "3D" base; self-drawn shapes, not official logos; same in both themes).
- **History, do not repeat:** lucide line icons in a dim box → "honestly the pdf word icons are weird" (PDF & Word nearly twins, sinking in dark mode); the strip removed completely → "honestly it became empty". So the strip stays, and icons must be colored and easy to recognize.
- An opening label "Upload materi dari:" before the strip was tried and **rejected** ("honestly ugly"); the strip has no label, don't add one.

**3. Alternating sections** `Feature` (in `page.tsx`)
- Title in **orange** (`text-primary`, 28/34px, desktop 38px and 42px from `xl`; enlarged from 34px with the owner's approval after comparing with Duolingo's 48px, **do not go bigger than this**) + one paragraph (desktop 17px) on one side, the illustration on the other (`flip` = illustration on the left). No lists, badges, or app mockups.
- All the page's `h2`s are now orange (`SectionHead`, CTA) for consistency.
- **One column width for all content:** hero, format strip, `Feature`, FAQ = `max-w-6xl px-5` (the final call to action is now in the full-width orange closing block), so the left edge of all titles lines up (the owner pointed at the FAQ title being 60px further left while `Feature` was still `max-w-5xl`: "notice the difference"). Only the header and footer are full-width.
- **Don't center too much** (owner compared with the Duolingo screenshot: "ours feels too centered"): on desktop the `Feature` illustration is 440px and **sticks to the outer edge of the column** (`lg:ml-auto lg:mr-0` / `flip`: `lg:mr-auto lg:ml-0`), not centered in its column, and each `Art` scene's content fills its box width (≈ 20–35px left over).
- The interactive showcase `Showcase` (grey band, centered title, 6 tabs of app mockups) was **deleted** a few hours later: the owner pointed at it, "that one-material section is different from the rest!". It became a normal `Feature` with scene `many` (a mind-map board + a Q&A panel; the scene was later removed from `Art.tsx`, see §3); backup `backup/landing-v6/…/Showcase.tsx.txt`. **All content sections must have the same shape (`Feature`); don't insert sections of another shape between them.**

**4. Illustrations** = `src/components/landing/Art.tsx`
- The mascot (`size="fill"`) + flat study objects with a "3D" base (`Tile`: PDF sheet, slide, card, question panel, choices); one scene and one pose per section (`hero` = `sit`, `notes` = `laptop`, `active` = `cards`, `exam` = `present`, `personal` = `note`).
- Colors come from the mascot drawing's palette (not tokens), so they are the same in both themes; the objects are still, with no sample text other than the labels "PDF" and "?".
- **(Superseded by v8: phones use `stillOnPhone`.)** **Phones (< 640px): the `Art` mascots are completely still** (`.landing-art` wrapper + rule in `globals.css`), 2026-10-08 owner request; only the closing block's `greet` mascot (rendered directly in `ClosingScene`, outside `Art`) keeps its animation.
- Shapes were checked by rendering to PNG (sharp) on light & dark backgrounds.

**5. Not changed** (approved, don't touch unless asked): the header and the FAQ layout (the CTA box and footer later became the orange closing block, see the next section).

**6. Background:** all white (no paper bands; and no orange footer even though Duolingo uses one, every background change before was rejected). *(Superseded for the footer by the closing block below, which the owner liked.)*

**7. Rejected, do not repeat:** the centered hero with `HeroPreview` (an "Pengantar Ekonomi" material card + three cards; backup `backup/landing-v6/`); a left-right hero with a big title and the mascot on a pile of books + a circle + bubbles: title 54px + scene 470px "too big, takes up so much space, like a PPT", after shrinking (42px + 380px) "still ugly" (`backup/landing-v5/`). Do not enlarge the hero title; do not add circles / bubbles / floating stat cards to illustrations.

## Closing, Duolingo style (2026-10-04; the owner liked the orange block: "that was already good")
The `bg-primary-soft` CTA box + white footer were replaced by:
1. **The final call to action on the page background**, centered (title `text-primary` 28/36/42px, grey paragraph, orange 3D button).
2. **`ClosingScene`** (`Art.tsx`): the top edge of the orange block is a **concave dip** like Duolingo's closing (flat at left and right, curving down in the middle, two levels: a ledge then the base). The `greet` mascot 230px stands inside the dip, with floating objects around it, some overlapping the orange edge, all things students recognize from the app and the same as the illustrations of other sections: left (material & notes) = a PDF sheet, a yellow slide, a blue notebook; right (study results) = a mind-map board, a pair of cards, an A+ sheet with a medal (phone: without the PDF sheet and the A+ sheet).
   - One fixed-scale scene (SVG `viewBox="-1500 0 3000 420"` + `xMidYMax slice`, scale via `--s`: 0.6 / 0.8 / 1), not a stretched image.
   - **Rejected:** loose floating green check badges and a streak flame ("check and flame aren't relevant"); don't use loose symbols (check, flame, star, heart, coin) even though Duolingo does.
3. **Footer** in the same orange block (`bg-primary text-on-primary` = `--primary-solid`, same in both themes) with white text; 4 columns, width `max-w-[110rem]`; `Logo inverse` = white wordmark + the dark-background head version; links underline on hover; white `focus-visible`; no divider line above the columns.

- **History, do not repeat:** five HILL-shaped (convex) versions were rejected one after another: a plain arc ("too plain, just round"), a thin stretched hill ("still not enough"), a tall hill ("too big"), a flat hill + stacked objects ("got worse"), a hill + objects in a row including a light bulb ("a light bulb?", "still don't like it"), until the owner found the cause: "what's missing is the hill, look at Duolingo, theirs is good" (sending a screenshot of Duolingo's closing, which is a concave dip). **Do not go back to a convex shape, and don't put the final call to action inside the orange block again.**
- **Hairline trap:** a fractional image height on a 125%-scaled screen once produced a thin screen-wide line at the seam between the image and the block. Guards: the image is a single color layer down to its bottom edge, and the footer block is `relative -mt-0.5` (overlapping 2px of the image's bottom edge).
- **Working lesson:** the word "ugly!" on the first attempt was misread by the agent as rejecting the whole block and it was reverted, though it meant "improve". When the owner says ugly/not enough, ask which part or ask for an example they consider good; for visual choices, make preview images (sharp) instead of guessing repeatedly.

## Section order (v9)
1. Hero = orange panel (uppercase title, two stacked buttons, format chips, giant Maha waving).
2. "Cara kerjanya" (`#cara-kerja`) = three pastel bento tiles 01 / 02 / 03.
3. "Siap UTS & UAS" (`#ujian`) = navy poster with giant Maha `exam` and the honest note.
4. "AI yang kenal cara belajarmu" (`#fitur`) = green poster with the giant Maha head and Kenalan answer chips.
5. FAQ (6 questions + `/bantuan`) → final CTA → closing dip with Maha v7 → 4-column footer.

### FAQ
- 5 old questions in their old order + "Apa itu Mahasiswa.app?" at the start (2026-10-04). "Apa bedanya dengan chatbot AI biasa?" was replaced by "Bagaimana cara mulainya?" (owner: the chatbot question is "not relevant"); don't put it back.
- **The landing FAQ exists to push new-user sign-ups:** each question must remove a doubt about signing up. **Strongly rejected 2026-10-04:** "Apakah catatan dari AI selalu benar?" with the honest answer "not always, AI can be wrong" ("this makes users hesitate to sign up … the CTA focuses on new-user sign-ups!"). Never put a question/sentence on the landing that admits a product weakness or creates doubt.
- **Layout stays:** two columns (title column 380px; on phone & tablet the title + its description are centered like other section titles, because the left-aligned version was pointed at by the owner via a phone screenshot; the title follows the `Feature` title size for consistency) with the title pinned left + cards `border-2 border-line bg-paper`.
- **Strongly rejected 2026-10-04** after the owner sent a screenshot of pelajarin.ai's FAQ without comment: (1) their layout, centered title + one column + plain cards without borders ("why did the design change, it was already good as before, just improve"); (2) 8 questions in their order, including "processing time" & "cheating" re-added ("too much plagiarism of pelajarin.ai, reduce the questions"). **Do not copy their list or order of questions.**

### Footer (2026-10-03; owner: "don't copy [pelajarin.ai] too closely, what matters is good and neat")
- **As wide as the topmost nav bar** (`max-w-[110rem] px-5 lg:px-16`, footer logo aligned with the nav logo; owner: "the footer is like that while the nav is full" about the `max-w-6xl` version); background same as the page (card); 4 equal-width columns:
  1. logo + tagline + an **Instagram @mahasiswa.app** pill (icon + username, intentionally kept at the owner's request; `INSTAGRAM` in `src/lib/site.ts`, also `sameAs` in JSON-LD);
  2. PRODUK (section links + Pusat Bantuan);
  3. LEGAL (Ketentuan Layanan, Kebijakan Privasi);
  4. HUBUNGI KAMI (a `Mail` icon + support@mahasiswa.app; a `MapPin` icon + "Palangka Raya, / Kalimantan Tengah" on two lines like an address so it doesn't wrap randomly at 1024px; `SUPPORT_EMAIL` / `LOCATION` in `site.ts`, also in the JSON-LD Organization).
- Column titles small caps 13px letter-spaced; links 14px grey → orange on hover; a line + "© year mahasiswa.app. Seluruh hak cipta dilindungi." centered. Phone: Produk & Legal side by side.
- **Rejected 2026-10-03:** a grey `bg-paper` background that became a separate block ("why is the background like that"); narrow columns so the address wrapped; the title "KONTAK" directly above the city; a full-width version 16px from the edge + a bold name above the address ("still ugly"); pastel gradient glow in the background ("gradient doesn't fit").
- Do not invent a phone number / full address / Discord. Section backgrounds alternate card/paper without lines.

## Do not invent claims
**Do not invent testimonials, user counts, or features that don't exist** (there is no user-test data yet).

## Same for signed-in and signed-out users (2026-10-04)
Owner request: "the not-logged-in landing page has 2 buttons, make the logged-in landing page the same; only the nav button differs".
- **The signed-out version is the reference**, so signed-in users also see the two hero buttons ("Mulai Belajar, Gratis" + "Saya sudah punya akun") and a closing button labelled the same as the hero button, "Mulai Belajar, Gratis" (`ctaLabel`; "Mulai Gratis Sekarang" was replaced 2026-10-04 with the owner's approval: one action, one label).
- Only the header button ("Masuk" / "Dashboard") and the buttons' destinations differ (`/register` & `/login`, or `/dashboard`). The label "Buka Dashboard" is no longer used.
- **Mistake not to repeat:** the agent once read that sentence backwards (made the hero a single "Mulai Belajar" button and removed "Saya sudah punya akun") and the owner got very angry; **neither hero button may be removed or relabelled.**

## Buttons: no arrows
**All landing buttons are text only, no arrow icon.** The owner rejected arrows twice: on the closing button ("why is there a -> sign") and on the header & hero ("why do the landing page buttons have ->, so weird, dashboard ->", 2026-10-04). Never put one back on any button.
- In the closing section ("Mulai dari satu materi hari ini.") the line "Gratis · Tanpa kartu kredit · Hapus akun kapan saja" was removed.

## Metadata, JSON-LD, misc
- Dedicated `metadata`: absolute title `SITE_TITLE` = "Mahasiswa.app - Pahami Materi Kuliah dengan AI, Siap UTS/UAS". Only the **format** of pelajarin.ai's tab title ("Name - Slogan") is imitated, at the owner's request 2026-10-04; their slogan "Platform Belajar AI untuk …" was used once and strongly rejected: "don't plagiarize, only follow the format". `SITE_NAME` = "Mahasiswa.app" is capitalized only in the tab title & metadata; the logo and page text stay lowercase. Title & `SITE_DESCRIPTION` live in `src/lib/site.ts`; keep ≤ 60 / ≤ 160 characters.
- JSON-LD: WebSite + SoftwareApplication + Organization + FAQPage built from `FAQS` (add/change an FAQ in one place only).
- Cards that can't be clicked don't use `.lift`; no continuous animation other than the mascot's quiet motion.
- **Status note:** this version has only been checked with `tsc` and `eslint` (the owner hasn't seen it on screen yet), so the layout may need tuning.
