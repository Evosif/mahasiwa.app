---
paths:
  - "src/components/Mascot.tsx"
  - "src/components/Logo.tsx"
  - "src/components/MahaFlat.tsx"
  - "src/components/MahaRig.tsx"
  - "src/components/PageBand.tsx"
  - "src/lib/maha-rig.ts"
  - "src/lib/app-icon.tsx"
  - "src/app/apple-icon.tsx"
  - "public/logo*"
  - "public/favicon.svg"
---

# Logo & mascot

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there. Quotes are the owner's reactions in translation; they explain *why* something was rejected, so don't repeat it.

## Logo v9 = Maha's graduation cap only (2026-12-18)
- Owner: "logo kita ganti topi toga itu aja gak usah ada kepala maskot". The same day a v8 (Maha v7's whole head) was built and replaced by this — don't put the mascot head back in the logo.
- The cap is drawn like Maha's (navy board, darker band, amber cord + tassel, tilted −8°) but **deeper proportions** (taller board and band, thicker cord) so it reads at 16px. Dark version = lighter slate board with a light edge.
- Single source **`src/lib/logo-mark.ts`**; **`npx tsx scripts/build-logo.tsx < /dev/null`** rewrites `public/logo-mark-light/dark.svg`, `favicon.svg` (board follows the browser theme via a media query), `logo-light/dark.svg` (cap + text) and `src/app/favicon.ico` (16 + 32 px). `src/lib/app-icon.tsx` renders the same SVG as a data-URI image for the PWA icons and the link-preview image (`/icon-*.png` are `force-static`: the dev server keeps the old one until restart). Cache version `?v=12`. Old v6 files: `backup/logo-v6/`.

## Logo v6 (2026-09-28, replaced — history)
- **What it is:** the **mascot's head**, a round orange head with a graduation cap. v6 fixed v5 (the owner asked for advice & a redesign): a bigger head filling the frame, a smaller cap that **sits on the head** (in v5 the cap looked like it floated in dark mode), bigger eyes with the white highlight **in the center** (a right-side highlight looked odd, as if glancing), an orange bottom shadow through a clipPath, a tighter gap to the text.
- **Not twins:** the **full-body** waving mascot lives on the empty Chat screen (`src/components/Mascot.tsx`). The owner wants the logo and mascot not to be twins (a version of the Chat mascot with another pose was rejected: "really ugly").
- **Files:** `public/logo-mark-*.svg`, `logo-*.svg`, `favicon.svg` (viewBox `4 5.75 40 40`), PNG icons `src/lib/app-icon.tsx` (background #FFF1E6). The dark version has a lighter cap + a light edge. A static `src/app/favicon.ico` (16+32 px, light version, generated from `icon-192.png`) exists only as a fallback for crawlers/legacy clients that request `/favicon.ico` directly — it does NOT follow the OS theme (2026-10-08; the theme-following favicon is still `favicon.svg`, see the gotcha in `AGENTS.md` §11).
- **Previous logos:** `backup/logo-v5/` (head v1), `backup/logo-v4/` (full-body mascot), `backup/logo-v3/` (folded paper + smiling face), `backup/logo-v2/`, `backup/logo-lama/`; how to restore is in their README.
- **Rejected:** an orange badge with a book + AI sparkle ("too slop").
- **`Logo` component** (`src/components/Logo.tsx`, 2026-10-02) = `LogoMark` (the head image) + the "mahasiswa.app" text as **HTML text** in Quicksand semibold (`font-display`), **not** `logo-*.svg`: an SVG loaded through `<img>` can't use web fonts, so the text fell back to Arial Bold (owner: "why bold like that, use its own font like pelajarin.ai"). One size for all: head 30px + text 17.5px (tuned by the owner in the landing header). `logo-light/dark.svg` stay for uses outside pages.
- **Whenever you change the logo,** bump `?v=` in `src/app/layout.tsx` and `src/components/Logo.tsx` (currently `?v=10`).

## Maha v7, flat & cute (2026-12-18, branch `redesign-jingga`: Dashboard, Mata Kuliah, Ujian)
- `src/components/MahaFlat.tsx` (server-safe SVG, viewBox 200×220): rounded-square orange body (`--maha-body`) with round bear ears (cream inside), back arm/leg/ear a shade darker (`--maha-shade`), cream belly (`--maha-cream`), short round arms/legs (left arm waves once), small tilted graduation cap with an amber tassel. No outlines, no gradients. Blinks via opacity lids.
- **Shape has a hand-made "distort"** (2026-12-18, owner: the shapes felt stiff, "lekukan shapenya terlalu kaku"; the reference bear also uses tubes for limbs, but with variation): body = `softRect` with **unequal corner radii, skewX(−6)**; arms/legs = `limb()` = **curved (banana) tubes that taper** from a thick base to a round end; legs are **short beans, slightly splayed**; ears are ovals tilted outward; the whole figure is rotated −4°. The face is **not** skewed. Keep the distortion subtle: a boxier body ("toaster") and long walking legs were tried and dropped. A pose system with a squircle body + open mouth + paw pads was tried and reverted by the owner ("lebih bagus yang sebelumnya, lebih minimal"): poses must keep this minimal face.
- **Face = minimalist**: eyes copied in spirit from the owner's flat-bear moodboard: **big white eyes that almost touch** (white is dominant), dark vertical oval pupils leaning toward the middle, a white "bite" highlight at the pupil's top-left (removed once, then restored by the owner: keep it); plus a small line smile. **No muzzle, no nose, no blush.**
- Rejected along the way, don't repeat: a dome without arms, googly eyes, toothy mouth ("creepy, gak imut"); solid black eyes without white ("sampah"); big white eyes with round pupils + muzzle + blush ("matanya jelek", "hilangin blush"); tiny dot eyes with a cut lid à la "Tao" (owner wanted the white more dominant).
- **Dashboard pose = close-up** (`<MahaFlat crop="closeup">`, viewBox head-to-chest; owner: "lebih zoom"): tilted −6° (plus the figure's own −4°), rising from the band's bottom-right corner (slides in once, `.maha-peek`), the waving arm is raised higher in the close-up (`ARM_WAVE_CLOSE`) so the paw waves beside the face. A literal zoom cut the mouth on phones and turned the arm into a stub. The "Haloo!" bubble was removed (owner request).
- **Dashboard entrance = a JS rig, VTuber-style** (2026-12-18; owner rejected the CSS version: "kaku banget, gak ada animasi masuknya", "kedipnya pake motion, jangan fade", "kaya rigging vtuber"). Engine `src/lib/maha-rig.ts` (pure, unit-tested in `maha-rig.test.ts`): one spring per part (`root`, `body`, `face`, `pupil`, `eyeL`/`eyeR`, `arm`, `earL`, `earR`, `cap`, `tassel`) → follow-through (ears & cap lag behind the head, the tassel swings like a pendulum), squash & stretch from the jump speed, face parallax when the head tilts. Springs are well damped on purpose (owner: "terlalu fluid" → little overshoot, small follow-through, very subtle idle); don't loosen them. Component `src/components/MahaRig.tsx` (`MahaBandCorner` = the band-corner wrapper) writes SVG `transform` attributes on `data-rig` groups each frame; the loop pauses when off-screen or the tab is hidden. Scene: big scale (1.85; 1.55 when the SVG is < 230 px wide) → only the graduation cap peeks up while the head tilts left/right → rises until the eyes show, glances left/right → **double blink: each eyeball (white + pupil) squashes flat toward its lower edge, swaps to a closed "∪" ink line while shut (`data-shut`), then reopens** (~210 ms). Rejected: opacity fade, and a body-colored lid sliding over the eye ("kaya ada lubang di mata"). The static `MahaFlat` no longer blinks → jumps to normal size while the arm swings up from hanging behind the belly and waves twice → idle: breathing, gentle head sway, random blinks (sometimes double) and glances. **Rest (no transform) = final pose**, so "Kurangi animasi" just clears the transforms (`[data-motion="reduce"] [data-rig] { transform: none }`). It plays fully under `prefers-reduced-motion` (the owner's laptop) on purpose. `/maskot` has a preview band with a "Putar ulang" button. To check frames without a browser, render `rigStartPose`/`createMahaRig().pose()` into the SVG with sharp (as done when building it).
- **Poses** (2026-12-18, owner: "mascotnya udah ganti ke versi paling terbaru" when redesigning Mata Kuliah & Ujian). Body, face and cap never change; only arms + the held object do. All drawing lives in `MahaFigure` (`MahaFlat.tsx`), shared by the static `MahaFlat` and the rig: `wave` (Dashboard), `folder` (Mata Kuliah: hugs an amber folder with a sheet of paper in front of the belly, both arms curled over it), `exam` (Ujian: one arm raised high holding a graded exam sheet — red score dot, green check rows — the other arm on the hip; the sheet has a thin grey backing so white paper still reads on white). `podium` (Leaderboard: stands behind a blue "1" podium block, both forearms resting on it — calm, not a celebration; the block is drawn outside the body group and the arms are drawn again after it in a second `data-rig="body"` group). `flame` (Streak, "menjaga api": the front arm is raised to the side, palm up, holding a small amber flame with a cream core — amber, not orange, so it reads against Maha's body and the orange band; the back arm curls onto the belly, drawn after the belly. The flame swings up with the arm in the `pop` entrance). `profile` (Profil, 2026-12-19: stands beside a wooden **easel** (`Easel` in `MahaFlat.tsx`) whose white canvas holds a cream backdrop and an **abstract flat painting** (owner asked for abstract, "kaya lukisan tapi gak usah detail banget", Gestalt closure): a green leaf shape (two arcs meeting at a point), an amber sun half-covered by a curved blue stroke (circle completed by the reader), and a curved red accent ending where the brush touches. Four shapes total, colours = the four paint dots on the palette. The first canvas version was a literal mini-Maha self-portrait (rejected as too detailed/literal; history in `HOW_TO_MADE_MAHA_ANIMATION_LIKE_CLAUDE_DID.md` §0.5). Easel drawn inside `data-rig="root"` before the `rotate(-4)` body wrapper so it stays upright and Maha + brush are in front. Right arm `ARM_BRUSH` holds a `Brush` (amber-deep handle, red bristles) touching the canvas; left arm `ARM_PALETTE` holds a `Palette` (amber wood, 4 paint dots, thumb hole) over the lower-left belly; belly is drawn before the palette. `ARM_SETUP.profile = { armPivot: {150,128}, armFrom: 42 }`. `VIEW.profile` full `-4 0 252 220`, band `-6 6 256 188`; `MahaBandSide` profile widths `132 / 208 / 236`. Rejected earlier versions (do not repeat): holding a horizontal ID card at the belly (`IdCard`), a lanyard name badge on the chest (`NameBadge`), and the mini-Maha self-portrait canvas). Crops: `full`, `closeup` (wave), `band` (head to belly, for page bands). Held objects use `--flat-*` + `--maha-paper-line`.
- **Profil scene** (2026-12-19): `scene: "profile"` in `MahaRig` / `maha-rig.ts` (`ARM_SETUP.profile`). Same entry as `pop` (rises from the bottom edge, brush arm swings from `armFrom = 42°` to the canvas), then at 0.75 s Maha turns to the easel (`lookX 2.6`, `lookY -0.6`, `body 1.6°`), blinks at 0.95 s, paints three small brush strokes (`arm -9° → 6° → -8° → 0` at 1.15 / 1.4 / 1.65 / 1.9 s), faces front again at 2.15 s, blinks at 2.35 s, then same calm idle from 2.7 s. `rigSetup(pose)` (exported from `MahaRig.tsx`) maps `wave` → `hello`, `profile` → `profile`, everything else → `pop`; `scripts/maha-preview.tsx` uses it so `frames … profile` renders the right scene (mock band width 236 for profile). Tested in `maha-rig.test.ts`.
- **Page bands** use `MahaBandSide pose` (rig scene `pop`: rises from below the band edge with a slight tilt, the arm/object swings into place from `ARM_SETUP[pose].armFrom`, one squash blink, then the same calm idle). Same damping and blink as the Dashboard; "Kurangi animasi" = final pose.
- **`/maskot`** (`src/app/(app)/maskot/page.tsx`, login required, not in any menu, `noindex`): owner's review page showing Maha full-body on a card and on the orange band, all poses, every band entrance with one "Putar ulang" button, and 160/96/64/40 px. It is the one page allowed to show several mascots.
- The logo is now v9 = Maha's graduation cap only (see the top of this file). Old `Mascot.tsx` poses (v6) are still used on pages not yet redesigned.

## Mascot across the site (2026-09-28)
`<Mascot pose size>` (`src/components/Mascot.tsx`, client; unique clipPath ids via `useId`; an unknown pose falls back to `wave`, so removed old poses are safe).
- **Size through `size`, not a `size-*` class:** `sm` 48px (inline), `md` 80/88px (default; empty screens & Chat), `lg` 88/112px (404, material processing).
- **Principles:** the owner asked "so it isn't plain", then rejected the same mascot everywhere ("left hand up everywhere, too template") and particles/sparkles/aura/confetti ("slop"). So **every page has its own scene**. New scenes must have a different *pose*, not just different objects; **one mascot per screen**.
- **Flat drawing style stays:** a polished volumetric version (bottom-right shadow, curved highlight, lower belly, tapered arms) was rejected 2026-10-01 ("got worse").
- **Arms** (2026-10-03): short & chubby (`Arm` width 7.2, length 8–15) without a hand ball at the end; the old thin long arms + ball were rejected ("too long and ugly"; backup `backup/maskot-tangan-panjang/`). Don't lengthen arms again.
- **Animations** all live in one "Maskot" block in `globals.css`; "Kurangi gerakan" disables all of them through `.mascot *`.
- **Before handing over a new pose,** render its SVG to PNG (sharp) and check it. For small sizes: render in a mock of the real row at 1× & 2×.

### Pose per page
| Page / state | Pose |
| --- | --- |
| Chat | `wave` |
| Dashboard | Maha v7 `wave` close-up in the hero band (empty state: flat icon) |
| Materi empty | `read` |
| Ujian | Maha v7 `exam` in the page band (empty state: flat icon, no mascot) |
| Kuis empty | `raise` (hand up) |
| Soal Ujian of a material, empty | `fight` |
| Preparing predictions | `write` (see below) |
| Mata Kuliah | Maha v7 `folder` in the page band (empty state: flat icon, no mascot) |
| Flashcards | `cards` / `cards-cheer` |
| Leaderboard | Maha v7 `podium` in the orange page band (empty state: flat trophy, no mascot) |
| Streak | Maha v7 `flame` in the orange page band (the band's hero is the streak number) |
| Profil | Maha v7 `profile` in the orange band (paints a self-portrait at an easel; the band's hero is the user's avatar & name) |
| Quiz results | **no mascot** (see below) |
| Not found (search) | `search` (magnifying glass, big eyes) |
| Material processing | `laptop` |
| 404 | `map` |
| Empty terms/chapters & missing preview | `think` |
| Landing hero | `sit` (see below) |
| Landing other sections | `laptop`, `cards`, `raise`, `present`, `note`, then `greet` in the CTA |
| Masuk & Daftar | **none** (see below) |

### Onboarding (2026-09-28)
- The owl emoji 🦉 "Maha" was replaced; the round `MascotFace` was rejected ("ugly, why round"); reusing `wave`/`present` was rejected ("template").
- Welcome = `salam` (2026-10-05; owner asked for a different pose, **not** a new mascot style: one hand on the chest like introducing itself, the other arm relaxed at the side, happy eyes + grin, small hop; the chest arm is drawn in `mid` so it sits in front of the body). It replaced `greet` (both hands open welcoming) on this screen; `greet` itself stays for the landing CTA. Each question = `note` (clipboard + pencil, eyes alternating between the board and the user; 2026-10-05 the pencil's pink eraser was removed — same lesson as `write`, it read like a second cheek). Account (guest) = `note` (same as the question screens). A dedicated `account` pose (member card) was tried three ways on 2026-10-10 — both hands like `plan`, overhead, one arm raised + card at the chest — and the owner rejected it outright ("parah gaje, hapus balikin"); it was deleted. **Lesson kept: held objects must overlap the orange body for contrast (a white card floating on the white background is unreadable), and a new scene must differ in body pose, not just the object.** Study plan = `plan` (holds a small checklist sheet — orange title line + three checkmarks — with both hands; 2026-10-10 the owner asked to fix the old pose. `deal` = both thumbs-up, **symmetric** — a version with a calendar on the left + a thumb on the right was rejected 2026-09-30: "ugly, not symmetric" — is no longer used but stays in the code).
- 2026-09-30: a happy pose `joy` for the Jenjang screen after the name is entered (clenched fist raised in a V + jumping) was tried and **rejected** ("ugly") and deleted; that screen stays `note`, and only its bubble "Wah, nama yang bagus, X!" was kept (deliberately gender-neutral). **Do not make celebration poses again unless asked.**
- Layout like Duolingo: welcome & plan = an `xl` mascot centered with a bubble above it (a bigger one, ≈ 200px, was rejected 2026-10-05: "too big"; the welcome has no logo and no progress bar); questions = a small mascot on the left + a bubble. The plan screen uses stat boxes + a card with solid icon tiles (redone 2026-10-05, see `onboarding.md`), not an emoji list.
- **Name:** the mascot introduces itself as "Maha" in the welcome bubble (`MASCOT_NAME` in `src/lib/site.ts`, 2026-10-05; picked by the agent when the owner asked for a name, not yet confirmed by the owner).

### `write` pose — avatar for "preparing predictions"
In the compact 45px row "Membaca catatan tiap bab…" (2026-09-29, after two rejections):
- From the chest up inside a `fill-primary-soft` circle so the face is big; head & cap stick out above the circle; paper at the bottom; the right hand with the arm coming from below writes with a yellow pencil without an eraser (a pink eraser looked like a second cheek).
- Body & eyes are still; only the pencil moves; done through `Scene.view` (tight viewBox) + `Scene.badge`.
- **Rejected:** a hugged pencil + tongue, and the mascot behind a navy desk — both became small & busy at 45px. The row's layout is correct; don't change it.

### Quiz results — no mascot
Previously `proud` / `clap` / `read`, removed 2026-09-28: "too forced", keep the focus on the student. The poses `proud` / `clap` were deleted from the code.

### Landing hero `sit` (2026-10-04, owner: "can you make the mascot for the landing page")
- Sits on a closed book (page edge facing the front, navy cover = the cap color, drawn in `under`), an open book in the lap held with two hands (symmetric), soles facing the reader (`Sole`, covering the default feet), open mouth. The body is still; the eyes alternate between the reader and the book (`mascot-peruse`); the soles swing slightly (`mascot-kick`).
- Now used in the Duolingo-style hero scene (`Art.tsx`, `size="fill"` = fills its wrapper; surrounded by a PDF sheet, a slide, cards, and a question panel, all flat).
- The landing uses one scene per section (`laptop`, `cards`, `raise`, `present`, `note`, then `greet` in the CTA), so on that page more than one mascot is fine as long as the poses differ.
- **Rejected:** a small mascot above the title with an app-look mockup below it (`backup/landing-v6/`) and a big scene on a pile of books ("like a PPT", `backup/landing-v5/`). Tried and dropped in prototypes: both hands on the cheeks (arms became lumps at the sides of the body) and an index finger up (looks like `raise`).

### Masuk & Daftar — no illustration and no mascot (2026-10-04, `AuthForm`)
Just a centered form. Six Masuk illustrations were rejected; the owner chose "Hapus ilustrasi", then pointed at Daftar "which still has a mascot", so the Daftar illustration (`raise` + a student card) was removed too. The scenes `login` / `register` and the poses `key` / `welcome` / `lock` were deleted from the code. **Do not add an illustration or mascot to these two pages unless asked.** Not on phone & tablet either (a small mascot above the title on phones was rejected: "mobile doesn't need to change").

**Masuk history, do not repeat** (owner: "I asked for a login mascot that is relevant to login"):
1. `wave` + a chapter-list sheet → "improve the login mascot to be relevant" (the arm was covered by the sheet, the mascot just looked like standing).
2. The same sheet + a mascot holding a key → "doesn't connect, I asked you to remake it" (the objects weren't related to each other).
3. The mascot in an open doorway → "even worse".
4. A key + padlock + password → "already good", but the small key at the end of one raised arm was rejected: the hand is "not consistent with the other mascots" (an arm with a grip ball at the end), the key is "dingy" (small, thick outline), and the pose equals `raise` in Daftar ("how can the mascot in register raise a hand the same way").
5. A big key lying across the body held with two hands + a big padlock → "really ugly … change the reference" (a long object across the body covers it and looks messy; a held object must be compact in front of the lower body).
6. Three login-form tiles in the `personal` scene style + a mascot hugging a padlock → the tiles "already good", the mascot "better delete it"; tiles alone without a mascot were not used either — the owner finally chose no illustration.

**Lessons:** all objects in a scene must be about **the same thing as the page**; held objects use `Hand` like other poses, not an arm + a ball; **Masuk and Daftar must use different poses**; draw under a temporary name first and check the PNG render before wiring it in (the owner sees pages straight from the dev server).
