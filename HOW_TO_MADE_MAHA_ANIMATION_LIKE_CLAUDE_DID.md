# How the Maha "VTuber-style" animation was made — full playbook

> **Ringkasan singkat (ID):** Maha digambar sebagai satu SVG (`MahaFlat.tsx`) yang bagian-bagiannya diberi penanda
> `data-rig="..."` (root, body, face, pupil, eyeL/eyeR, arm, earL/earR, cap, tassel). Gerakannya bukan CSS keyframe,
> tapi **rig pegas** murni di `src/lib/maha-rig.ts` (satu spring per bagian, di-step 240 Hz, ada follow-through,
> squash & stretch, kedip squash, tatapan acak). Komponen klien `MahaRig.tsx` menulis atribut `transform` SVG tiap
> frame lewat `requestAnimationFrame`. Semua pose berbagi badan/wajah/topi yang sama; yang berubah hanya lengan +
> benda yang dipegang. Halaman memakai `MahaBandSide pose="..."` di dalam pita jingga `relative overflow-hidden`.
> Pratinjau tanpa browser: `npx tsx scripts/maha-preview.tsx poses|frames ...`. Tes: `src/lib/maha-rig.test.ts`.

Everything below is written for the next agent (or human) who wants to add another pose or animation with the
**exact same feel** as the existing ones. Read this plus `.claude/rules/maskot-logo.md` before touching the mascot.

---

## 0. How Claude thinks when designing a pose/scene (brainstorming framework)

> Owner's note (2026-12-19): "di leaderboard juga bahkan ada hal hal lain seperti panggung juaranya itu, jadi
> maksudnya claude brainstormingnya matang gitu gak asal pake pola yang berulang. Tapi ya tetap utamakan kualitas."
> The leaderboard podium is the reference for *how to think*: don't just attach another held object to the belly.
> Invent a small **stage/scene** that belongs to that page's meaning, then make Maha interact with it.

### 0.1 The rule in one line

**A pose is a tiny story about the page's job — a stage + a body pose + a gesture + a motion beat — not a sticker
held in the paws.** The body/face/cap stay Maha; the *situation* changes per page. One page = one scene = one
distinct silhouette.

### 0.2 The questions to ask (in order) before drawing anything

1. **What is this page about for the user, in one noun?**
   Dashboard = returning student who saves the streak; Mata Kuliah = courses/classes; Ujian = exam prediction;
   Leaderboard = ranking; Streak = keeping the flame alive; Profil = *me / who I am*.
2. **What is the "stage" of that noun in real Indonesian student life?** A stage is an environmental prop
   standing beside/around Maha that the scene can hang on — not something in the paws.
   - Leaderboard → a **podium block** (blue #1 block) Maha stands *behind*, leaning forearms on it.
   - Streak → a **small flame** kept alive on the raised palm (fragile thing being protected).
   - Ujian → a **graded exam sheet** raised high (the thing being predicted/handed in).
   - Mata Kuliah → a **folder** hugged in front.
   - Profil → **a camera on a tripod taking a profile photo** (a "profil" is literally a profile picture; Maha poses
     in front of the camera — one paw akimbo on the hip — and small sparkles pop around the camera on two shots while
     Maha blinks). The
     tripod camera is the stage. (Earlier: an easel painting a picture — kept as the backup pose `painting`, but a
     tester said painting doesn't fit Profil.)
   - Future ideas: Flashcard → a giant study card on an easel/stand being flipped; Kuis → a buzzer/desk with answer
     plates; Beranda/landing → something environmental (not another palm-held object).
3. **Does the stage change the body pose (not only the object)?** The owner has rejected "standing still + object"
   more than once. Good poses alter at least two of: arm silhouette, tilt/lean, what is hidden behind a prop, the
   forearm contact point. In Leaderboard both forearms rest on the block; in exam one arm is high + one on the hip;
   in Profil the left paw is akimbo on the hip and the right arm is `ARM_REST` (posing), body turns toward the
   camera and leans slightly twice.
4. **Where is the contrast?** A held/leaning object must overlap the orange body, the cream belly, or a band edge —
   never float on white. White paper gets a thin grey backing (`--maha-paper-line`). Flat two-tone fills only
   (`--flat-*` + a `-deep` shade). No outlines, gradients, shadows, glass.
5. **What does it do over time?** Every scene has an **entrance beat**, one **character beat** (the gesture that
   tells the story), and a **calm idle**. Not a celebration, not a loop of random squats.
   - hello: cap peek → rise → glance → double blink → jump + wave ×2 → idle.
   - pop (folder/exam/podium/flame): rise with tilt → arm/object swings into place → one blink → idle.
   - profile (kamera tripod): rise with akimbo paw swinging in → turn/gaze to camera → shot 1: **3 small sparkles pop
     one after another + blink** → tilt a bit the other way → shot 2: **3 different sparkles + blink** → face front →
     small blink → idle.
   - painting (cadangan easel): rise → turn/gaze to canvas → paint three small strokes with the brush → face front →
     blink → idle.
6. **Does it repeat an earlier page's choreography?** If the previous page already used "holds X in front of
   belly", the next must not. Check the pose table (§3.4) and deliberately pick a different composition:
   *in front* (folder), *raised side* (exam), *behind a block* (podium), *palm up* (flame), *in front of a tripod
   camera, posing* (profile), *beside an easel* (backup `painting`), *corner close-up* (wave).
7. **Will it read at the real size and crop?** Check 390 px phone band (mascot ≈ 112–132 px wide) and desktop
   (≈ 190–236 px). Thin details disappear; the big silhouette (ears + cap + prop) must read first. Headline text in
   the band needs right padding to clear it. Also check the cap is not clipped by `VIEW[pose].band`.
8. **Is it calm, not goofy?** No celebration poses, no toothy mouth, no muzzle/blush/outlines, no confetti or
   sparkles. The humor comes from the situation, not from exaggeration.

### 0.3 What went wrong in the rejected Profil versions (so you can recognize the pattern)

| Version | Why it failed | Lesson |
| --- | --- | --- |
| Avatar placeholder white circle | Looked like white spilled on orange | Colour belongs to the theme: warm `--maha-cream` on the band. |
| Holding a horizontal ID card in both paws at the belly (`IdCard`) | Felt like a generic "person holds a card" clip-art; same "held object at belly" composition as folder; paws covered the card | A card in front of the belly is not a *stage*; it's a sticker. |
| Lanyard name badge on chest (`NameBadge`) | Still a "thing on the belly" variant; the lanyard crossed the face/chest and looked like decoration | Changing object ≠ changing pose/composition. |
| Easel + brush + palette (`Easel`, `Brush`, `Palette`) + abstract canvas | Pose direction accepted ("oke good") after the canvas art was swapped twice (literal portrait → abstract Gestalt closure). Then tester Adi Yaksa said painting doesn't fit the Profil page; owner: "simpan aja animasi lukisan kita" → kept as backup pose `painting` (still on `/maskot`), replaced on Profil by the camera tripod | The pose and its motion were good craft, but the **page meaning** must match: Profil = your profile photo, not art class. Keep rejected-but-good work as a named backup pose instead of deleting it. |
| Camera on a tripod + akimbo pose (`CameraStage`, `ARM_AKIMBO`, `data-spark` sparkles) | Chosen for Profil (2026-12-19, waiting for owner review) | A "profil" is literally a photo: stage = camera tripod, action = posing while small sparkles pop around the camera. |
| One big flash star that swells (`data-rig="flash"`) | Rejected by owner: "gak suka sama animasi kilauannya, mending dibuat sparkling aja hilang hilang kecil" | Camera flash = several tiny sparkles that appear/disappear in sequence, not one big shape scaling up. |

### 0.4 Checklist before you call a pose "done"

- [ ] One-sentence story: "Maha ___ at/with ___ to say ___ for the ___ page."
- [ ] Composition differs from all rows in the pose table (§3.4) — stage position (beside / behind / raised / corner)
      and body contact point are new.
- [ ] Silhouette reads at 132 px (phone) and 236 px (desktop) on the orange band; cap not clipped.
- [ ] Object overlaps body or uses a grey backing; colours only from tokens; two flat tones per object.
- [ ] Scene has entrance + character beat + idle; springs stay damped (`z ≥ 0.62`); rest pose = final pose.
- [ ] Previewed offline (`poses` + `frames`) and checked in the real band at 1280 px and 390 px, light & dark.
- [ ] `/maskot` updated, tests added, docs (`maskot-logo.md`, `halaman-akun.md`, this file) updated.

### 0.5 Profil pose: easel → camera tripod (the current `profile`)

After the abstract canvas was approved ("oke good"), a tester (Adi Yaksa) said the painting doesn't fit the Profil
page. The owner asked to **keep the painting animation** and to think of a Maha variant that fits Profil. Chosen
concept: **a profile photo shoot**.

- **Stage**: `CameraStage` — a flat navy camera (same navy as the graduation cap: `--maha-cap` / `--maha-cap-band`)
  on an amber tripod at the right of Maha, inside `data-rig="root"` before the `rotate(-4)` body wrapper (upright,
  behind Maha's arm layer). Camera body `188,84 52×44 r11` tilted `-4°`; top reel `204,76 20×12`; shutter button
  `227,77 10×7` amber; side grip `226,92 8×28`; lens: `--flat-blue-deep` circle r15 + `--flat-blue` r10 + white
  specular dot r3.2 at `192,102` facing Maha; tripod legs + neck in `--flat-amber-deep` / `--flat-amber`. Six small
  4-point **sparkles** around the camera (`data-spark="0..5"`, hidden by default) at the coordinates in `SPARKS`
  (maha-rig.ts): `(244,50) (250,74) (232,40) (247,44) (240,78) (228,36)`, alternating `--flat-cream` / `--flat-amber`,
  base scales `0.85 0.6 0.7 0.75 0.55 0.65`. (The first version used one big flash star that swelled — owner
  rejected it: "gak suka sama animasi kilauannya, mending dibuat sparkling aja hilang hilang kecil".)
- **Pose**: `ARM_AKIMBO = limb([54,124],[18,140],[48,164],27,22)` (mirror of `ARM_HIP`, drawn *behind* the body in
  shade so only the elbow bump shows on the left — clean like `exam`), plus `ARM_REST` (shade) for the right arm and
  no paw in front of the belly. `ARM_SETUP.profile = { armPivot: {54,124}, armFrom: -48 }`: the akimbo paw swings
  down/hangs during the rise, then tucks to the hip.
- **Scene `profile`** (`IDLE_AT.profile = 2.8`): rise (0.12) → arm to hip (0.38) → turn toward camera: `lookX 2.6,
  lookY -0.4, body 1.4°` (0.75) → **shot 1** at 0.95: blink 0.96 + `spark1` pops, `spark2` at 1.05, `spark3` at 1.15
  (each switched back off 0.2 s later: 1.15 / 1.25 / 1.35) → tilt the other way `body -1.5°, lookX 1.8` (1.38) →
  **shot 2** at 1.60: blink 1.61 + `spark4` pops, `spark5` at 1.70, `spark6` at 1.80 (off at 1.8 / 1.9 / 2.0) → face
  front (2.2) → small blink (2.42) → idle.
- **Sparkle rig parts** (`spark1..spark6`): `SPARK_PARTS`, `SparkPart`, `SPARKS` exported from `maha-rig.ts`. Each has
  a spring `(0, 420, 0.7)` (fast pop, calm). `pose()` emits `translate(x y) scale(v) translate(-x -y)` when `v > 0.06`,
  else `""`, and `RigPose.sparks: boolean[]` (`v > 0.06`) drives `visibility` of the `[data-spark]` elements in
  `MahaRig` (collected next to `[data-shut]`; under `data-motion="reduce"` all are hidden). A new moving part is picked
  up automatically by `MahaRig` because it queries every `[data-rig]` in the SVG; visibility toggles like `sparks`
  need one extra line in `apply()`.
- **Sizes**: `VIEW.profile` full `-4 0 256 220`, band `-6 6 260 188`; `MahaBandSide` profile/painting width
  `134 / 212 / 240`; band text `pr-[7.5rem] sm:pr-[14.75rem] lg:pr-[17.25rem]`; preview mock width 240.
- **Backup**: the whole easel + brush + palette + abstract canvas remains as pose `painting`, scene `painting`,
  `ARM_SETUP.painting = { armPivot: {150,128}, armFrom: 42 }`, `VIEW.painting` full `-4 0 252 220`, band
  `-6 6 256 188`; shown on `/maskot` (not used by any page).

### 0.6 The easel canvas (backup `painting`): from literal portrait to abstract (Gestalt Closure)

History (2026-12-19):
1. **Mini-Maha portrait v1** (simple rounded rect + dots + floating hat) → "lukisan yang dibikin maha coba di
   redesign".
2. **Mini-Maha portrait v2** — rebuilt with the real `softRect` body + `skewX(-6)`, ears behind the body, big white
   eyes with leaning pupils + bite highlight, cream belly, and the actual cap geometry scaled `0.35` at
   `translate(159.6 63.4)`. Owner liked the pose ("oke good") but then asked: *"mending ganti lukisan yang dibikin
   maha jadi seperti lukisan abstrak gitu tapi pastikan bentuknya kaya lukisan tapi gak usah detail banget, paham
   gak? ingat prinsip Closure (prinsip Gestalt)"*.
3. **Abstract v3 (current)** — see below. When the owner says "coba bikin variant", generate a contact sheet of
   several compositions (drawn in SVG, rendered with sharp) and pick the strongest rather than tweaking blindly. The
   six candidates tried: current (blob + dots), `orbit` (open blue arc around an amber disc), `daun` (green leaf +
   sun crossed by a blue arc + red accent), `slab` (tilted blue capsule + amber circle + red hook), `arc+dot` (open
   blue circle + small amber dot + red hook), `sunset` (amber half-sun over a blue strip). Chosen: **daun &
   matahari** — it reads as a *painting* (a leaf, a sun, a horizon-like stroke) while staying pure geometry.

**Current canvas (`Easel` in `MahaFlat.tsx`, inside the white canvas 84×78 at `158,64`):**

- `--flat-cream` backdrop rect `162,68 76×70 rx 5`.
- **Green leaf** — `M168 126C172 112 186 104 204 108C200 122 186 132 168 126Z` (`--flat-green`). One closed
  leaf shape from two arcs meeting at pointed tips: the eye reads "leaf" without a stem or veins.
- **Amber sun** — `circle cx=216 cy=92 r=11` (`--flat-amber`), half covered by the blue stroke: *closure*, the
  reader completes the circle behind the stroke.
- **Blue stroke** — `M196 88C206 98 218 100 232 94`, stroke 7, round caps (`--flat-blue`), crossing in front of
  the sun like a horizon/cloud; the ends are open on purpose.
- **Red accent** — `M210 110C218 104 228 106 230 116`, stroke 5.5, round caps (`--flat-red`), a short open arc
  whose right end meets the brush tip (`Brush` runs `M176 141 224 108` with red bristles at ~`221..230,108..120`).
- Colours are exactly the four paint dots on the `Palette` (red, blue, green, cream) so the palette "explains"
  the painting.
- **Gestalt principles used**: *closure* (sun half hidden by the stroke; open strokes read as complete gestures),
  *similarity* (same palette across palette/canvas), *proximity* (four shapes grouped in the frame as one
  composition), *simplicity* (no outlines, no detail; max 4 shapes).
- **Why abstract wins**: at 130 px phone width the canvas is ~46 px wide — a literal face turns into noise, while
  four flat colour shapes still read as "a painting". It also keeps the canvas from competing with Maha's own face.
- Canvas/easel non-painting parts unchanged: white canvas with `--maha-paper-line` backing, clamp block, amber
  ledge, amber-deep A-frame legs. Easel group is inside `data-rig="root"` before the `rotate(-4)` body wrapper.
- `VIEW.painting`: full `-4 0 252 220`, band `-6 6 256 188`; `MahaBandSide` width for painting `134 / 212 / 240`;
  `maha-preview.tsx` frame mock width for painting 240.

**Design rule for illustrations made *by* Maha**: prefer 3–5 flat, open forms the viewer completes (a circle cut by
a stroke, an arc, a leaf-shape, a dot) over literal objects with faces/details. It must look like art (composition,
negative space, a brush touch), not like an icon set or a diagram.

---

## 1. Files and their jobs

| File | Role |
| --- | --- |
| `src/components/MahaFlat.tsx` | **The drawing.** `MahaFigure` = shared SVG body (with `data-rig` markers), helpers (`limb`, `Limb`, `softRect`, `BODY_PATH`, `EYES`, `EYE_Y`, `VIEW`, `ARM_SETUP`, `MahaPose`, `MahaCrop`; exports are `Limb`, `BODY_PATH`, `EYES`, `EYE_Y`, `VIEW`, `ARM_SETUP`, `MahaFigure`, `MahaFlat`, types), pose props (`Folder`, `PodiumBlock`, `Flame`, `ExamSheet`, `CameraStage`, `Easel`, `Brush`, `Palette`), and the static server-safe `<MahaFlat>`. |
| `src/lib/maha-rig.ts` | **The motion engine (pure, no DOM).** Spring solver, `RigPose`, `RigSetup`, `createMahaRig()`, `rigStartPose()`, scenes and cue lists, idle behaviour, `BLINK_Y`, `SHOULDER`. Unit-tested. |
| `src/lib/maha-rig.test.ts` | Vitest tests for the engine (start pose, hello stages, blink shape, rest pose, 60 s stability, pop scene, profile camera scene with sparkles, painting backup scene) — 8 tests. |
| `src/components/MahaRig.tsx` | **The browser loop.** `<MahaRig pose>`, `rigSetup(pose)`, `MahaBandCorner` (Dashboard close-up), `MahaBandSide` (page-band poses). Collects `[data-rig]` groups, writes `transform` attributes each frame, pauses off-screen / hidden tab, honours `data-motion="reduce"`. |
| `src/components/PageBand.tsx` | Orange page header used by Mata Kuliah / Ujian (passes `pose` to `MahaBandSide`). |
| `scripts/maha-preview.tsx` | Offline renderer (sharp) — `poses` contact sheet and `frames` timeline of any rig scene. Does **not** use a browser. |
| `src/app/(app)/maskot/page.tsx` + `RigDemo.tsx` | Review page (`/maskot`, login only, not in the menu, `noindex`): all poses, all band entrances with a "Putar ulang" button, sizes. |
| `src/app/globals.css` | Mascot tokens (`--maha-*`, `--flat-*`), `[data-motion="reduce"] [data-rig] { transform: none !important }`, and the tiny CSS `.maha-wave` used only by the static `MahaFlat` (not the rig). |

The app is Next.js 16 App Router; pages are server components. `MahaFigure` renders on the server fine; `MahaRig`
is a client component that hydrates and starts the `requestAnimationFrame` loop.

---

## 2. Mental model in one picture

```
MahaFlat.tsx (SVG drawing)                      maha-rig.ts (pure math)                     MahaRig.tsx (DOM)
┌──────────────────────────────┐    data-rig     ┌─────────────────────────────┐   pose()   ┌──────────────────────┐
│ <g data-rig="root">          │ ◄────────────── │ springs: rootY, scale, body,│ ─────────► │ querySelectorAll      │
│   <g rotate(-4)>             │                 │ sq, lookX/Y, arm, ear, cap, │  RigPose   │ [data-rig] once       │
│     <g data-rig="body">      │                 │ capY, tassel, blinks[]      │            │ setAttribute(transform)│
│       legs, ears, body path  │                 │                             │            │ rAF loop 1/240 substep │
│       held object + arm      │                 │ createMahaRig({setup}).step │            │ pause off-screen/tab   │
│       belly, face, cap       │                 │ .pose() → strings per part  │            │ clear under reduce     │
│     </g>                     │                 └─────────────────────────────┘            └──────────────────────┘
│   </g>                       │
│ </g>                          │
└──────────────────────────────┘
```

- **Rest pose = no transforms.** Every `RigPose` string is an SVG `transform`; when the rig is idle at the end or
  "Kurangi animasi" is on, the transforms are empty/stripped and the SVG shows its natural drawing. This is why
  "rest = final pose" works and why tests can assert final transforms are near zero.
- **One spring per part**, not keyframes. Each cue just changes a spring's target (`s.x.to = ...`), the solver
  handles easing, overlap and follow-through.
- **Animation is data-driven per pose** via `RigSetup = { scene, armPivot, armFrom }`; `rigSetup(pose)` picks the
  scene and arm pivot for a pose.

---

## 3. Anatomy of Maha v7 (`MahaFlat.tsx`)

Coordinate box: **200 × 220**. The figure is drawn inside `<g transform="rotate(-4 102 200)">` so the whole body
leans slightly; the face is deliberately *not* skewed.

### 3.1 Reusable geometry helpers

```ts
// Curved, tapering limb (banana tube) from p0 through control p1 to p2, thick w0 → w2, round ends.
// Returns: { d (path), pivot (CSS % origin for the static wave), start/end circles }
const ARM_HANG_L = limb([52, 128], [36, 152], [66, 172], 27, 23);
```

`limb(p0, p1, p2, w0, w2)` samples 18 quadratic segments, offsets left/right by the tapering half-width, builds a
closed path, and exposes:
- `d` — path string
- `pivot` — `"x% y%"` string for the CSS `transform-origin` (only used by static `.maha-wave`)
- `start`, `end` — `{cx, cy, r}` circles for round caps

`<Limb shape={ARM} fill="var(--maha-body)" />` draws the three pieces.

`softRect(x, y, w, h, [tl, tr, br, bl])` = squircle-like rounded rectangle with four independent corner radii.
`BODY_PATH = softRect(38, 49, 128, 134, [48, 54, 42, 46])`, then applied with
`transform="translate(102 116) skewX(-6) translate(-102 -116)"`.

### 3.2 Body constants (never change without the owner)

| Thing | Value |
| --- | --- |
| Body rect | `BODY_PATH` at `38,49` size `128×134`, skewX `-6°` around `(102,116)` |
| Whole figure rotation | `rotate(-4 102 200)` |
| Front/back colours | `--maha-body` (`#ff8a3d`) / `--maha-shade` (`#f2711c`) |
| Belly | `<ellipse cx="103" cy="160" rx="30" ry="18" rotate(-3 103 160) fill="var(--maha-cream)">` |
| Ears | `earL` at `(56,64)` rx16 ry17, inner rx7.6 ry8.6, `rotate(-14 56 64)`; `earR` at `(149,61)` rx15 ry16, inner rx7.2 ry8.2, `rotate(16 149 61)`; `earR` uses shade |
| Legs | `LEG_FRONT = limb([86,172],[82,183],[76,192],26,23)`, `LEG_BACK = limb([120,172],[124,183],[130,192],26,23)` |
| Eyes | `EYES = [{cx:84, px:89}, {cx:120, px:115}]`, `EYE_Y = 100`: white `rx 17 ry 18.5`, pupil `rx 7.2 ry 10.5` at `EYE_Y + 3`, white highlight `circle r 4.4` at `(px-5.2, EYE_Y-6.2)` |
| Mouth | `<path d="M96 126q6 5.1 12 0" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round">` |
| Cap | rotated `-8°` around `(104,40)`; board path, band, amber cord, tassel group `data-rig="tassel"`, amber bobble |
| Blink shut path | `shutPath(cx) = M(cx-13) (BLINK_Y-3) Q(cx) (BLINK_Y+6) (cx+13) (BLINK_Y-3)` with `BLINK_Y=109`, hidden by `data-shut` |
| Static arm for `wave` | `ARM_REST = limb([150,128],[171,134],[170,158],27,23)` on the shade layer |

Colours come **only** from tokens: `--maha-body`, `--maha-shade`, `--maha-cream`, `--maha-ink`, `--maha-cap`,
`--maha-cap-band`, `--maha-paper-line`, `--flat-amber`, `--flat-amber-deep`, `--flat-orange`, `--flat-blue`,
`--flat-blue-deep`, `--flat-green`, `--flat-red`, `--flat-cream`. White paper always gets a thin
`--maha-paper-line` backing layer behind it so it stays readable on white cards.

### 3.3 Draw order (inside `data-rig="body"`)

1. Back arm / behind-body arms — all shade colour: `ARM_REST` for `wave`; `ARM_HIP` for `exam`; for `profile` both
   `ARM_REST` and `ARM_AKIMBO` (the akimbo arm sits behind the body so only its elbow bump shows on the left); none
   for the others.
2. `LEG_BACK` (shade), `LEG_FRONT` (body).
3. `earL` group, `earR` group.
4. Body path.
5. Belly + held object + arm(s), according to pose:
   - `folder`: belly → arm group (folder + right arm + left arm) — folder covers the belly.
   - `painting`: arm group (brush + right arm `ARM_BRUSH`) → belly → `Palette` + left arm `ARM_PALETTE` (palette
     sits over the lower-left belly); the `Easel` (with the abstract canvas) is drawn earlier in `root`, before the
     rotated body wrapper, so the easel stays upright and Maha + brush are in front of the canvas.
   - `profile`: arm group is empty of props; the `CameraStage` (camera + tripod + six hidden `data-spark` sparkles) is drawn earlier in
     `root`, before the rotated body wrapper, so the tripod stays upright; then the usual `arm → belly` order runs.
   - `flame`: arm group (flame + raised arm) → belly → back arm `ARM_BELLY`.
   - default (`wave`, `exam`, `profile`): arm group → belly.
   - `podium`: **skip** belly here; the podium block is drawn *outside* the body group after it, then the arm
     group is drawn again inside a second `<g data-rig="body">` so it tilts/squashes with the body while the block
     stays upright.
6. `data-rig="face"`: eyes (`eyeL`/`eyeR` wrapping white + `pupil` group), hidden shut paths, mouth.
7. `data-rig="cap"`: cap + `data-rig="tassel"` inside it.

Why this matters: the rig fills every element with the same `data-rig` name, so repeating `data-rig="body"` for
the podium arms (or any future overlay) works automatically.

### 3.4 Poses already built

| Pose | Page | Arms & object | `VIEW.band` | `ARM_SETUP` (pivot / `armFrom`) | Scene |
| --- | --- | --- | --- | --- | --- |
| `wave` | Dashboard (close-up, corner) | left arm waves (`ARM_WAVE_CLOSE` in close-up), right arm `ARM_REST` behind belly; no object | `full`/`closeup` only | `HELLO_SETUP`: shoulder `(52,128)`, `armFrom = -147.4` (hanging straight down behind belly) | `hello` |
| `folder` | Mata Kuliah | hugs an amber folder (`Folder`) with a white paper sheet; `ARM_HUG_L/R` curl over its edges | `16 8 174 182` | `(104,178)` / `8` | `pop` |
| `exam` | Ujian | raised arm `ARM_RAISE` holds a graded `ExamSheet` (red score dot, green check rows, grey backing); other arm `ARM_HIP` on the hip | `-28 2 220 188` | `(54,124)` / `-72` | `pop` |
| `podium` | Leaderboard | both forearms `ARM_LEAN_L/R` rest on the blue `PodiumBlock` with a white "1"; block drawn after body and arms re-drawn in second `data-rig="body"` | `20 8 168 202` | `(104,150)` / `7` | `pop` |
| `flame` | Streak | raised palm `ARM_FLAME` holds an amber `Flame` with cream core (amber so it reads against orange); back arm `ARM_BELLY` on the belly, drawn after belly | `-14 14 204 180` | `(54,128)` / `-58` | `pop` |
| `profile` | Profil (2026-12-19) | poses for a profile photo beside a **camera on a tripod** (`CameraStage`): navy camera (cap colours) with blue lens facing Maha, amber tripod, six small sparkles (`data-spark="0..5"` at `SPARKS` coords, hidden at rest, pop in sequence on the two shots); left paw akimbo `ARM_AKIMBO` `limb([54,124],[18,140],[48,164],27,22)` behind the body in shade, right arm `ARM_REST` in shade; nothing held in front | `-6 6 260 188` (full `-4 0 256 220`) | `(54,124)` / `-48` (akimbo arm) | `profile` |
| `painting` (backup, not used on a page) | `/maskot` only (`painting`) | stands beside a wooden **easel** (`Easel`) with a white canvas, cream backdrop and an **abstract flat painting** (green leaf, amber sun half-covered by a curved blue stroke, curved red accent touched by the brush; Gestalt closure); right arm `ARM_BRUSH` `limb([150,128],[172,140],[183,136],27,23)` holds the `Brush` (amber-deep handle, red bristles) touching the canvas; left arm `ARM_PALETTE` `limb([52,128],[34,148],[54,162],27,23)` holds the `Palette` (amber wood, four paint dots, thumb hole) over the lower-left belly | `-6 6 256 188` (full `-4 0 252 220`) | `(150,128)` / `42` | `painting` |

Notes:
- History of the Profil pose (2026-12-19): horizontal ID card in both paws (`IdCard`, rejected) → lanyard name badge
  (`NameBadge`, rejected) → easel + abstract painting (`painting`, accepted as craft, then tester Adi Yaksa said
  painting doesn't fit Profil → kept as backup pose) → **camera tripod (`profile`, current)**. Don't bring the first
  two back; the easel stays as `painting` only. Details in §0.5 and §0.6.
- `VIEW[pose]` must contain `full` and `band` (and `closeup` for `wave`). `MahaRig` uses `closeup` for `wave`,
  `band` for everything else; `MahaFlat` defaults to `full`.
- `ARM_SETUP` is `Record<Exclude<MahaPose, "wave">, { armPivot: {x,y}; armFrom: number }>` — every new non-wave pose
  needs an entry or TypeScript errors.

---

## 4. The rig parts (`data-rig` reference)

`RigPart` in `maha-rig.ts`:

```ts
export type RigPart =
  | "root" | "body" | "face" | "pupil" | "eyeL" | "eyeR"
  | "arm" | "earL" | "earR" | "cap" | "tassel"
  | "spark1" | "spark2" | "spark3" | "spark4" | "spark5" | "spark6";
```

| Part | What it is in the SVG | Transform emitted (final rest = identity) |
| --- | --- | --- |
| `root` | outermost `<g>` around everything | `translate(0 y) translate(120 170) scale(s) translate(-120 -170)` — anchor `ANCHOR = (120,170)` (bottom-right so big scale grows up-left). `rootT(y, s)`. |
| `body` | body group (legs, ears, body, arm, belly, face, cap) | `translate(102 184) rotate(θ) scale(sx sy) translate(-102 -184)` — tilt pivot is the feet `(102,184)`; squash/stretch scales around feet |
| `face` | eyes + mouth group | `translate(body.x * 0.3, -stretch * 3)` — small parallax / lift on stretch |
| `pupil` | group inside both eyes (drawn twice, same name) | `translate(lookX lookY)` — glance in mascot pixels (idle ±3.2 / ±1.5) |
| `eyeL` / `eyeR` | white eye + pupil group per eye | `translate(cx 109) scale(1+0.06b, 1-0.85b) translate(-cx -109)` while blinking; `""` when open (`scale y = 0` when shut) |
| `arm` | arm group (arms + held object) | `rotate(deg pivotX pivotY)` — pivot from `RigSetup.armPivot` |
| `earL` | left ear group | `rotate(deg 62 76)` (follow-through + stretch) |
| `earR` | right ear group | `rotate(deg 142 73)` |
| `cap` | graduation cap group | `translate(0 capDy) rotate(deg 104 50)` |
| `tassel` | tassel group inside cap | `rotate(deg 140 40)` — pendulum lag, clamped ±16° |
| `spark1..6` | six small sparkles around the camera (only in `profile`'s `CameraStage`, `data-spark="0..5"`) | `translate(x y) scale(v) translate(-x -y)` around `SPARKS[i]` when the spark spring `v > 0.06`, else `""`; `RigPose.sparks[i]` toggles `visibility` in `MahaRig` |
| `shut` (not a part) | boolean in `RigPose` | React toggles `visibility` of `[data-shut]` paths |

`RigPose = Record<RigPart, string> & { shut: boolean }`.

---

## 5. The spring engine (`maha-rig.ts`)

### 5.1 The solver

```ts
type Spring = { x: number; v: number; to: number; k: number; z: number };
const spring = (x, k, z) => ({ x, v: 0, to: x, k, z });
function tick(s: Spring, h: number) {
  const c = 2 * Math.sqrt(s.k) * s.z;          // damping coefficient from damping ratio z
  s.v += (-s.k * (s.x - s.to) - c * s.v) * h;  // F = -k(x-to) - c v
  s.x += s.v * h;
}
```

- `k` = stiffness (higher = snappier), `z` = damping ratio. Overshoot ≈ `e^(−πz/√(1−z²))`.
- **Owner rejected "terlalu fluid"** (too bouncy). Keep `z ≥ 0.62` for bodies/ears/cap, `z ≥ 0.7` for big moves;
  small follow-through only. Current values:

| Spring | Initial | k | z | Purpose |
| --- | --- | --- | --- | --- |
| `rootY` | hidden Y (`stages` or `POP_HIDDEN=150`) | 140 (150 when rising, 190 on hello jump) | 0.7 (0.72–0.78) | vertical entry / jump |
| `scale` | `startScale` (hello) or `1` (entry scenes) | 200 | 0.82 | zoom to normal |
| `body` | 0 | 160 | 0.78 | head/body tilt in degrees |
| `sq` | 0 | 360 | 0.75 | squash & stretch factor from velocity |
| `lookX` / `lookY` | 0 | 260 | 0.9 | pupil glance |
| `arm` | `setup.armFrom` | 130 (150–260 in cues) | 0.75 (0.72) | arm/object swing |
| `ear` | 0 | 170 | 0.62 | ear lag |
| `cap` | 0 | 140 | 0.62 | cap lag |
| `capY` | hidden | 200 | 0.7 | cap vertical lag |
| `tassel` | 0 | 90 | 0.38 | pendulum follow-through |
| `spark1..6` | 0 | 420 | 0.7 | sparkle scale 0 → 1 (× base scale, visible while `x > 0.06`) |

### 5.2 Stepping

`rig.step(dt)` clamps nothing itself but splits `dt` into substeps of max `1/240 s`:

```ts
step(dt) {
  const n = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    t += h;
    while (ci < cues.length && cues[ci][0] <= t) cues[ci++][1]();
    if (t >= idleAt) idle();
    stepOnce(h);
  }
}
```

`MahaRig.tsx` caps `dt` per frame to `0.05 s` (`Math.min(0.05, (now - last) / 1000)`) so a stalled tab doesn't jump.

### 5.3 Coupling (follow-through) in `stepOnce`

```ts
s.sq.to = clamp(-s.rootY.v * 0.0003 - s.scale.v * 0.03, -0.05, 0.07); // stretch from velocity
s.ear.to = s.body.x;                 // ears chase body angle
s.cap.to = s.body.x;                 // cap chases body angle
s.capY.to = s.rootY.x;               // cap chases vertical motion
s.tassel.to = clamp(-(s.cap.x - s.body.x) * 1.5 + s.rootY.v * 0.015, -16, 16); // pendulum
```

Everything else is just `tick`ing all springs. In `pose()`:

```ts
const stretch = s.sq.x;
const sy = 1 + stretch + breathe;          // breathe only after idle begins
const sx = 1 - stretch * 0.5 - breathe * 0.4;
const earRel = (s.ear.x - s.body.x) * 1.2;
const capDy = clamp((s.capY.x - s.rootY.x) * 0.05, -4, 4);
```

### 5.4 `rootT`, `stages`, `POP_HIDDEN`

```ts
const ANCHOR_X = 120, ANCHOR_Y = 170;
const rootT = (y, s) =>
  `translate(0 ${r2(y)}) translate(${ANCHOR_X} ${ANCHOR_Y}) scale(${r2(s)}) translate(${-ANCHOR_X} ${-ANCHOR_Y})`;

// Hello (hero) stages: positions in mascot space mapped through scale S around the anchor
function stages(S) {
  const yAt = (y) => ANCHOR_Y + (y - ANCHOR_Y) * S;
  return { hidden: 182 - yAt(20), cap: 88 - yAt(20), eyes: 88 - yAt(100) };
}
const POP_HIDDEN = 150; // entry scenes start 150 px below, scale 1
```

`hidden` puts the top of the cap just below the band's bottom edge (y = 182 in band crop coordinates);
`cap` shows the whole cap; `eyes` shows the eyes. Entry scenes (`pop`, `profile`) start at `POP_HIDDEN` with
`scale = 1` (no zoom), because page bands are smaller than the Dashboard hero.

### 5.5 Blink

```ts
function blinkAt(dt: number) {
  if (dt < 0 || dt > 0.21) return 0;
  if (dt < 0.06) return (dt / 0.06) ** 2;     // close 60 ms
  if (dt < 0.11) return 1;                    // shut 50 ms
  const u = (dt - 0.11) / 0.1;
  return (1 - u) ** 2;                         // open 100 ms
}
```

In `pose()`: `b = max(blinkAt(t - at))` over pending blink times; `shut = b > 0.9`;

```ts
const eye = (cx) => b === 0 ? "" :
  `translate(${cx} ${BLINK_Y}) scale(${r2(1 + 0.06 * b)} ${shut ? 0 : r2(1 - 0.85 * b)}) translate(${-cx} ${-BLINK_Y})`;
```

React (`MahaRig.tsx`) toggles `visibility` of `[data-shut]` paths when `shut` flips. **Never** fade opacity and
**never** slide a lid over the eye (owner: "kaya ada lubang di mata"). The white eye squashes toward its lower
edge, then a curved "∪" line replaces it while closed.

### 5.6 Idle (after `IDLE_AT[scene]`)

- Body sway: `0.6 * sin(2π·it / 6.5)` degrees.
- Breathing: `0.008 * min(1, it/1.5) * sin(2π·it / 3.6)` added to `sy`.
- Random blink every `2.8–6 s`; 20 % chance of a double blink (`t + 0.27`).
- Random glance every `4–7 s`: `lookX ±3.2`, `lookY ±1.5`, held `1–1.6 s`, then back to 0.
- Blink entries older than 1 s are shifted out of the array.
- `random` is injectable (`createMahaRig({ random: () => 0.5 })`) so tests and previews are deterministic.

---

## 6. Scenes — full timelines

`IDLE_AT = { hello: 4.2, pop: 1.25, profile: 2.8, painting: 2.7 }`. A cue is `[timeSeconds, () => { ... }]`, executed once
when `t` reaches it. Cues only change spring targets (`to`) or push blink times.

### 6.1 `hello` (Dashboard, pose `wave`, `startScale` 1.85 desktop / 1.55 when SVG width < 230 px)

| Time | Cue |
| --- | --- |
| 0.10 | `rootY.to = st.cap` (cap peeks from the bottom edge, scale 1.85) |
| 0.50 | `body.to = -4` (head tilts left) |
| 0.80 | `body.to = 3` (tilts right) |
| 1.05 | `body.to = 0` |
| 1.10 | `rootY.to = st.eyes`, `k=150, z=0.78` (rises until eyes visible) |
| 1.45 | `lookX.to = -3.4; lookY.to = 0.6` (glances left) |
| 1.80 | `lookX.to = 3.4` (glances right) |
| 2.10 | `lookX.to = 0; lookY.to = 0` |
| 2.25 | push blinks `2.25, 2.52` (double blink) |
| 2.80 | `rootY.to = 0, k=190, z=0.74; scale.to = 1` (jumps to normal size) |
| 2.85 | `arm.to = 0` (arm swings up from hanging) |
| 3.30 | `arm.to = -24, k=260, z=0.72` (wave 1 out) |
| 3.50 | `arm.to = 8` (wave 1 back) |
| 3.70 | `arm.to = -24` (wave 2 out) |
| 3.90 | `arm.to = 8` (wave 2 back) |
| 4.10 | `arm.to = 0` (rest) |
| 4.20 | idle starts |

`ARM_HANG = -147.4°` around `SHOULDER = (52,128)` makes the waving arm point straight down behind the belly in
the start pose.

### 6.2 `pop` (page bands: `folder`, `exam`, `podium`, `flame`)

| Time | Cue |
| --- | --- |
| 0.12 | `rootY.to = 0, k=150, z=0.72` (rises from `POP_HIDDEN`), `body.to = -3` (slight tilt) |
| 0.38 | `arm.to = 0, k=150, z=0.72` (arm/object swings from `armFrom` into place) |
| 0.50 | `body.to = 0` |
| 0.95 | push blink `0.95` (one squash blink) |
| 1.25 | idle starts |

Per-pose `armFrom` values (see table §3.4): folder `8`, exam `-72`, podium `7`, flame `-58`. The held object
lives inside the `data-rig="arm"` group, so it swings with the arm automatically.

### 6.3 `profile` (Profil band, 2026-12-19 — posing for the camera tripod)

| Time | Cue |
| --- | --- |
| 0.12 | rise: `rootY.to = 0, k=150, z=0.72`, `body.to = -3` |
| 0.38 | `arm.to = 0, k=150, z=0.72` (akimbo arm swings from hanging at `-48°` to the hip) |
| 0.55 | `body.to = 0` |
| 0.75 | turn to the camera: `lookX.to = 2.6`, `lookY.to = -0.4`, `body.to = 1.4` |
| 0.95 | **shot 1**: `spark1.to = 1`; blink `0.96` |
| 1.05 | `spark2.to = 1` |
| 1.15 | `spark1.to = 0`; `spark3.to = 1` |
| 1.25 | `spark2.to = 0` |
| 1.35 | `spark3.to = 0` |
| 1.38 | tilt the other way: `body.to = -1.5`, `lookX.to = 1.8` |
| 1.60 | **shot 2**: `spark4.to = 1`; blink `1.61` |
| 1.70 | `spark5.to = 1` |
| 1.80 | `spark4.to = 0`; `spark6.to = 1` |
| 1.90 | `spark5.to = 0` |
| 2.00 | `spark6.to = 0` |
| 2.20 | face forward: `lookX.to = 0`, `lookY.to = 0`, `body.to = 0` |
| 2.42 | small blink `2.42` |
| 2.80 | idle starts |

The akimbo arm pivot is the left shoulder `(54,124)`; `armFrom = -48°` makes it hang down during the rise, then
tuck to the hip. The camera/tripod (`CameraStage`) are not rigged; only the six sparkles move (visibility + scale),
and the tripod stays upright on the band.

### 6.4 `painting` (backup easel pose, 2026-12-19 — not used on a page)

| Time | Cue |
| --- | --- |
| 0.12 | rise: `rootY.to = 0, k=150, z=0.72`, `body.to = -3` |
| 0.38 | `arm.to = 0, k=150, z=0.72` (brush arm swings from hanging at 42° up to the canvas) |
| 0.55 | `body.to = 0` |
| 0.75 | turn to the canvas: `lookX.to = 2.6`, `lookY.to = -0.6`, `body.to = 1.6` |
| 0.95 | blink `0.95` |
| 1.15 | brush stroke 1 up: `arm.to = -9, k=220, z=0.72` |
| 1.40 | stroke 1 down: `arm.to = 6` |
| 1.65 | stroke 2 up: `arm.to = -8` |
| 1.90 | brush back: `arm.to = 0` |
| 2.15 | face forward: `lookX.to = 0`, `lookY.to = 0`, `body.to = 0` |
| 2.35 | blink `2.35` |
| 2.70 | idle starts |

The brush arm pivot is the right shoulder `(150,128)`; `armFrom = 42°` makes the brush arm hang down beside the
body during the rise, then swing up to the canvas. The left arm + palette are not in the `data-rig="arm"` group —
they stay still relative to the body (the palette rests over the belly).

Selection: `const cues = setup.scene === "hello" ? helloCues : setup.scene === "profile" ? profileCues : setup.scene === "painting" ? paintingCues : popCues;`

---

## 7. `MahaRig.tsx` — the loop and wrappers

```ts
export const rigSetup = (pose: MahaPose): RigSetup =>
  pose === "wave"
    ? HELLO_SETUP
    : { scene: pose === "profile" ? "profile" : pose === "painting" ? "painting" : "pop", ...ARM_SETUP[pose] };
```

On mount (`useEffect([pose])`):
1. Collect all `[data-rig]` elements once: `parts: [RigPart, Element][]`; collect `[data-shut]`.
2. `apply(p)` writes each `el.setAttribute("transform", p[k])` (or removes it when empty) and toggles `visibility` of
   shut lines when `p.shut` changes.
3. If `document.documentElement.dataset.motion === "reduce"`: `apply({})` (clear all transforms = final pose) and
   stop — no rAF loop.
4. Otherwise create the rig: `createMahaRig({ startScale: svg.getBoundingClientRect().width < 230 ? 1.55 : 1.85, setup: rigSetup(pose) })`,
   `apply(rig.pose())`, then start `requestAnimationFrame`.
5. Frame: `rig.step(last ? Math.min(0.05, (now - last) / 1000) : 0); last = now; apply(rig.pose());`.
6. `IntersectionObserver` on the SVG stops the loop when scrolled away / restarts when visible; `visibilitychange`
   stops when the tab is hidden. Cleanup cancels rAF, disconnects the observer and removes the listener.

Render:
```tsx
const crop = pose === "wave" ? "closeup" : "band";
<svg ref={svgRef} viewBox={VIEW[pose][crop]} overflow="visible" className={className} aria-hidden>
  <MahaFigure pose={pose} crop={crop} start={rigStartPose(1.85, setupOf(pose))} />
</svg>
```
The SSR markup uses `rigStartPose` so the first paint is already hidden below the band edge (no flash at rest
pose before hydration). Note the server always passes `1.85` to `rigStartPose`; the effective `startScale` chooses
the mobile value at runtime — the start pose is the same hidden position for both hello and pop? For `hello`
`rigStartPose(1.85)` is the hidden position; on narrow screens the client recomputes with 1.55 on first frame.

Wrappers (inside an orange band that **must** be `relative overflow-hidden`):
- `<MahaBandCorner />` — Dashboard: absolute bottom-right, `-rotate-6` wrapper, widths `185 → 250 → 320 px` by
  breakpoint, `pointer-events-none`, `aria-hidden`. Uses the default `wave` pose.
- `<MahaBandSide pose="..." />` — page bands: absolute `-bottom-3 right-1 sm:right-4 lg:right-8`; widths:
  podium `112 / 160 / 176`, profile & painting `134 / 212 / 240`, others `124 / 170 / 190`. Profil band text has
  `pr-[7.5rem] sm:pr-[14.75rem] lg:pr-[17.25rem]`.
- Text in the band must keep `pr-[8rem]`-ish padding on phone and `pr-[13.5rem] lg:pr-[16rem]` on desktop (see
  `PageBand.tsx` / `profil/page.tsx`) so the mascot never covers text.

`globals.css`:
```css
[data-motion="reduce"] [data-rig] { transform: none !important; }
```
Under `prefers-reduced-motion` (the owner's laptop has Windows animation effects off) the rig **still plays fully**
on purpose — only the in-app "Kurangi animasi" switch (`data-motion="reduce"` on `<html>`) stops it.

---

## 8. Reuse list — what you can take as-is for a new animation

| Need | Reuse | Where |
| --- | --- | --- |
| Spring physics, damping, 240 Hz substeps | `spring`, `tick`, `clamp`, `r2` | `maha-rig.ts` (currently private; copy or export if needed) |
| Pose output type | `RigPose`, `RigPart` | `maha-rig.ts` |
| Start pose (SSR) | `rigStartPose(startScale, setup)` | `maha-rig.ts` |
| Blink curve | `blinkAt` + `eye()` + `BLINK_Y` + `shutPath` | `maha-rig.ts` / `MahaFlat.tsx` |
| Follow-through defaults | ear/cap/capY/tassel lines in `stepOnce` | `maha-rig.ts` |
| Idle breathing/sway/blink/glance | `idle()` | `maha-rig.ts` |
| Figure drawing & parts | `MahaFigure`, `limb`, `Limb`, `softRect`, `BODY_PATH`, `EYES` | `MahaFlat.tsx` |
| Held-object / stage helpers | `Folder`, `ExamSheet`, `Flame`, `PodiumBlock`, `CameraStage`, `Easel`, `Brush`, `Palette` (pattern for new objects / "stages", incl. `data-spark` hidden sparkles and behind-body arm) | `MahaFlat.tsx` |
| Band scale/tilt wrappers | `MahaBandCorner`, `MahaBandSide` | `MahaRig.tsx` |
| Loop/observer/reduce logic | `MahaRig` + `rigSetup` | `MahaRig.tsx` |
| Pose → scene mapping | `rigSetup` + `IDLE_AT` + `RigSetup` | both |
| Offline preview | `scripts/maha-preview.tsx` (`poses`, `frames`) | repo scripts |
| Test helpers | `nums`, `rootYS`, `run` | `maha-rig.test.ts` |
| Colour tokens | `--maha-*`, `--flat-*`, `--maha-paper-line` | `globals.css` |

What must be **new per pose**: the `MahaPose` union member, `VIEW` entry, `ARM_SETUP` entry, arm limbs via
`limb()`, the held object component (if any), branches in `MahaFigure`'s arm group, placement in draw order and the
belly condition, and the band wrapper width if it is wider/taller than usual.

What must be **new per scene**: an `IDLE_AT` entry, an `RigSetup` scene name, a cues array, the selection line in
`createMahaRig`, the start-pose convention (`rigStartPose`: `entry = setup.scene !== "hello"`), the mapping in
`rigSetup`, and tests. If a scene needs new moving parts, add a spring in `s`, a cue target, a transform in
`pose()`, and a `data-rig` group in `MahaFigure` with that name (reusing an existing part name applies to all its
elements).

---

## 9. Step-by-step: add a new pose (e.g. `library` holding a book)

1. **Draw first, wire later.** Add to `MahaFlat.tsx`:
   - `export type MahaPose = "wave" | "folder" | "exam" | "podium" | "flame" | "profile" | "library";`
   - Arms: `const ARM_BOOK_L = limb([52,128],[34,150],[68,165],27,23);` etc. Use `limb()` (curved, tapered,
     w0 ≈ 27–28, w2 ≈ 22–25, short — long arms were rejected).
   - Object component, e.g. `function Book() { ... }` using `--flat-*`, `#fff` paper + `--maha-paper-line`
     backing, placed so it **overlaps the orange body or belly** (a white object floating on white is unreadable).
   - `VIEW.library = { full: "0 0 200 220", band: "16 8 174 182" }` (check nothing is clipped).
   - `ARM_SETUP.library = { armPivot: { x: 102, y: 160 }, armFrom: 10 }`.
   - In `MahaFigure`:
     - arm group: `{pose === "library" && <><Book /><Limb shape={ARM_BOOK_R} fill="var(--maha-shade)" /><Limb shape={ARM_BOOK_L} fill="var(--maha-body)" /></>}`
     - back arm line in the body group: add `pose === "library"` next to `wave` if using `ARM_REST`.
     - belly condition inside the body group: like `folder`, render `{belly}{arm}` if the object covers the
       belly; otherwise `{arm}{belly}`.
2. **Pick the entrance.** If the basic rise + arm swing + blink is enough, use scene `pop` with no engine changes;
   otherwise add a new scene (next section).
3. **Preview** (no browser):
   ```powershell
   cmd /c "npx tsx scripts/maha-preview.tsx poses C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\poses.png < NUL"
   cmd /c "npx tsx scripts/maha-preview.tsx frames C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\lib.png library < NUL"
   ```
   Open the PNG (the Read tool shows images) and inspect at 100 %: arm joins, paw overlap, clipped edges, object
   readability on orange, band crop. For a zoom, crop with sharp:
   ```js
   sharp(src).extract({ left: x0, top: 0, width: 620, height: H }).resize(1240).toFile(dst)
   ```
4. **Add to `/maskot`** (`src/app/(app)/maskot/page.tsx` `POSES` and, if it has its own scene, `RigDemo.tsx`).
5. **Wire into a page band:** either `<PageBand pose="library" ... />` (extend `PageBand`'s `pose` union and
   `MahaBandSide`'s if needed) or a custom band like Profil:
   ```tsx
   <section className="fade-up relative mb-8 overflow-hidden rounded-[28px] bg-primary text-on-primary sm:min-h-[214px]">
     <div className="relative z-10 px-5 pb-6 pt-6 pr-[8.5rem] sm:px-8 sm:py-8 sm:pr-[13.5rem] lg:pr-[16rem]">…</div>
     <MahaBandSide pose="library" />
   </section>
   ```
6. **Tests & checks:** `npx vitest run src/lib/maha-rig.test.ts`, `npm run typecheck`,
   `npx eslint <changed files>`.

---

## 10. Step-by-step: add a new animation scene

Example — a hypothetical `study` scene that rises, squashes a blink, then nods twice:

1. `maha-rig.ts`:
   ```ts
   const IDLE_AT = { hello: 4.2, pop: 1.25, profile: 2.7, study: 2.6 } as const;
   export type RigScene = keyof typeof IDLE_AT;
   ```
2. Make sure `RigSetup.scene` accepts it (`RigScene` is derived from `IDLE_AT`, so done).
3. Add the cue array inside `createMahaRig` (uses `s`, `blinks`, `st`):
   ```ts
   const studyCues: [number, () => void][] = [
     [0.12, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.72 }); s.body.to = -3; }],
     [0.38, () => { Object.assign(s.arm, { to: 0, k: 150, z: 0.72 }); }],
     [0.55, () => { s.body.to = 0; }],
     [0.95, () => { blinks.push(0.95); }],
     [1.25, () => { s.body.to = 3; }],
     [1.45, () => { s.body.to = -2; }],
     [1.65, () => { s.body.to = 0; }],
     [1.9, () => { blinks.push(1.9); }],
   ];
   const cues = setup.scene === "hello" ? helloCues : setup.scene === "profile" ? profileCues : setup.scene === "study" ? studyCues : popCues;
   ```
4. `rigStartPose` and `createMahaRig` already treat any scene other than `"hello"` as an entry scene
   (`entry = setup.scene !== "hello"`): starts at `POP_HIDDEN = 150` with scale 1.
5. `MahaRig.tsx`: map the pose to the scene in `rigSetup(pose)`:
   ```ts
   export const rigSetup = (pose: MahaPose): RigSetup =>
     pose === "wave" ? HELLO_SETUP
     : pose === "profile" ? { scene: "profile", ...ARM_SETUP[pose] }
     : pose === "study" ? { scene: "study", ...ARM_SETUP[pose] }
     : { scene: "pop", ...ARM_SETUP[pose] };
   ```
   (Or add a `scene` field to `ARM_SETUP` if you prefer keeping it data-driven.)
6. Preview frames:
   ```powershell
   cmd /c "npx tsx scripts/maha-preview.tsx frames C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\study.png study 0.1,0.3,0.5,0.8,1.0,1.3,1.6,2.8 < NUL"
   ```
   `frame()` in `maha-preview.tsx` picks `rigSetup(pose)`; default times are `hello`-specific for `wave`,
   `profile`-specific for `profile`, otherwise pop times — pass explicit times for new scenes.
7. Tests in `maha-rig.test.ts`, following the `profile` test:
   ```ts
   const setup: RigSetup = { scene: "study", armPivot: { x: 102, y: 160 }, armFrom: 10 };
   const rig = createMahaRig({ startScale: 1.85, random: () => 0.5, setup });
   run(rig, 1.02); expect(rig.pose().shut).toBe(true);
   run(rig, 3.5);
   expect(Math.abs(rootYS(rig.pose().root)[0])).toBeLessThan(1);
   expect(Math.abs(nums(rig.pose().arm)[0])).toBeLessThan(1);
   ```
   Note: blink shut window for a blink pushed at `t0` is `t0 + 0.06 .. t0 + 0.11`; stepping to `t0 + 0.07`
   (e.g. `1.02` for `0.95`) lands inside it. Testing exactly `t0 + 0.03` won't be shut yet.
8. If you add a new moving part: add `spring(...)` in `s`, set its target in `stepOnce` or a cue, emit it in
   `pose()`, add a `data-rig="name"` group in `MahaFigure` and extend `RigPart`. The `MahaRig` registry picks it up
   automatically from the DOM.

---

## 11. Offline preview tool (`scripts/maha-preview.tsx`)

Renders the real React SVG (server `renderToStaticMarkup`) with token colours parsed from `globals.css`, then
composites PNGs with sharp. Write output to the OS temp folder, **never the repo**.

```powershell
# All poses: full + band/closeup crops side by side
cmd /c "npx tsx scripts/maha-preview.tsx poses C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\poses.png < NUL"

# Timeline of a rig scene inside a mock band (default: pop times, or hello times for wave, profile times for profile)
cmd /c "npx tsx scripts/maha-preview.tsx frames C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\p.png profile 0.1,0.3,0.5,0.8,1.0,1.45,2.1,3.0 < NUL"
```

- `frame(pose, p)` replaces the `data-rig` transforms on the SSR markup with the rig pose and toggles `data-shut`
  visibility; the mock band is 460×250 with `bg-primary` (`--primary-solid`) and rounded 28 px clip.
- Dashboard (`wave`) in the mock uses width 320 rotated −6°, other poses width 190 (176 for `podium`) right 32 —
  matching the real wrappers approximately. Good enough to judge motion, not pixel parity.
- The contact sheet labels each tile (`t=0.30s`, `profile · band`).
- On Git Bash/Linux use `< /dev/null`; on Windows `cmd /c "... < NUL"` so tsx doesn't wait on stdin.

For real-page verification use headless Chrome via `C:\Users\Administrator\AppData\Local\Temp\1\opencode\cdp.mjs`
(login with a throwaway `desain-qaN@t.id` account, `POST /api/auth/register` + `POST /api/onboarding`, cookie
`mhs_session`, steps `goto / eval / viewport / shot / sleep`; delete the account afterwards with a targeted mongoose
script — never a wildcard delete). See `AGENTS.md` §15.4.

---

## 12. Tests (`src/lib/maha-rig.test.ts`)

Run: `npx vitest run src/lib/maha-rig.test.ts` or `npm test`.

Helpers:
```ts
const nums = (s: string) => (s.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const rootYS = (s: string) => { const n = nums(s); return [n[1], n[4]]; }; // [translateY, scale]
const run = (rig, until) => { while (rig.time < until - 1e-9) rig.step(Math.min(1/60, until - rig.time)); };
```

Covered:
- start pose (hidden below edge, big scale, arm hanging)
- `hello` cap peek → eyes visible, still big
- blink is squash (eye scale < 1, then shut, then `eyeL === ""` when open)
- hello rest pose (root y ≈ 0, scale 1, arm ≈ 0) and 60 s idle stability (no NaN, sway < 3)
- `pop` scene: start hidden, blink at 0.95, rest pose by 2 s
- `profile` scene: start hidden with brush arm at `armFrom = 42°`, blink at 0.95, turned to canvas & painting
  (body > 1°, arm < -2°, pupil x > 1), second blink at 2.35, rest pose by 3.4 s (root y ≈ 0, scale 1, arm/body/pupil
  ≈ 0)

`vitest.config.ts` aliases `@` to `src` and `server-only` to `src/test/server-only.ts`. **Known environment
gotcha:** there is a stray `C:\Users\Administrator\package.json` containing a 503 HTML page (from some unrelated
proxy); esbuild walks up and fails with `Unexpected "<" in JSON`. It was renamed to `package.json.bak-503-html` in
this session — if it comes back, rename it again before running `npm test`.

---

## 13. What Claude already built (examples & history)

1. **Maha v7 design** (`MahaFlat.tsx`, 2026-12-18): flat orange squircle body with bear ears, cream belly, short
   tapered banana limbs, big white eyes with leaning dark pupils + white "bite" highlight, line smile, navy
   graduation cap with amber tassel. Rejected along the way: dome without arms, googly eyes, toothy mouth, black
   eyes, muzzle + round pupils + blush, small dot eyes / cut lid. Never add muzzle/nose/blush/outline/gradient.
2. **Static `MahaFlat`** (server-safe) for cards and small sizes; `wave` plays one CSS `.maha-wave` on `/maskot`;
   the rig is the real animation.
3. **VTuber-style rig** (`maha-rig.ts` + `MahaRig.tsx`, 2026-12-18): spring-per-part, fly-in close-up with cap
   peek → eyes → glance → double blink → jump + wave ×2 → idle. Rejected: CSS keyframes ("kaku banget"), opacity
   blink, sliding lid, overly fluid springs.
4. **`pop` scene + `MahaBandSide`**: all page bands (Mata Kuliah `folder`, Ujian `exam`, Leaderboard `podium`,
   Streak `flame`) rise with their object swinging into place, one blink, then idle. `PageBand` component wraps
   the orange band + title/description/stats/action + `MahaBandSide`.
5. **`profile` pose + scene** (2026-12-19): easel stage with an abstract flat painting canvas (leaf, sun cut by a
   blue stroke, red accent at the brush tip — §0.5), brush in the right paw, palette in the left; scene turns to the
   canvas, paints three strokes with the brush, then faces front. Earlier versions (horizontal ID card in both paws;
   lanyard name badge on the chest; literal mini-Maha self-portrait canvas) were rejected by the owner and replaced.
6. **Review tooling**: `/maskot` page with all poses, band entrances (`RigDemo` with "Putar ulang"), sizes; and
   `scripts/maha-preview.tsx` to render poses/frames offline with sharp.
7. **Tests**: `maha-rig.test.ts` (8 tests at the time of writing) and the offline frame previews used to validate
   every pose/scene visually before handing over.

Per-page pose history: Dashboard = `wave` close-up (corner, `MahaBandCorner`); Mata Kuliah = `folder`; Ujian =
`exam`; Leaderboard = `podium`; Streak = `flame`; Profil = `profile`; onboarding/landing/empty states still use
the old `Mascot.tsx` v6 poses (not part of this rig) until those pages are redesigned.

---

## 14. Gotchas & rejected directions (do not repeat)

- **No CSS keyframes for the mascot rig.** Owner explicitly wanted VTuber-like rigging; CSS version was rejected.
- **Damping matters.** "terlalu fluid" = too much bounce; keep `z ≥ 0.62` bodies, `≥ 0.7` big moves, tiny
  follow-through. Don't amplify idle motion.
- **Blink = squash + "∪" line**, not opacity fade, not a body-coloured lid sliding down.
- **Rest pose must be the final pose** (empty transforms) so `data-motion="reduce"` clears transforms and everything
  still looks right; never put a CSS `transform` on the page band wrapper (breaks fixed elements elsewhere) and
  use `backwards` fill-mode for CSS animations.
- **One mascot per screen**; no celebration poses unless asked (podium/flame are calm, not cheering).
- **Held objects must overlap the orange body or belly** and white paper needs a grey backing. Objects live in
  the `data-rig="arm"` group so they swing with the arm.
- **Don't clip the cap/object**: check `VIEW[pose].band` and the `MahaBandSide` width at 390 px and desktop;
  text in the band needs right padding to clear the mascot.
- **Server vs client startScale**: `MahaRig` passes `1.85` to `rigStartPose` for SSR; at runtime `startScale` is
  `1.55` when the SVG is narrower than 230 px. Keep the start pose hidden in both cases.
- **`data-rig="body"` can appear twice** (podium arms) — the component maps every element with the same name.
- **Tokens only** — no hardcoded hex colours in TSX; use `--maha-*` / `--flat-*` / `--maha-paper-line` (white `#fff`
  is allowed only for paper/eye white and white text as elsewhere in the codebase).
- **Schema/doc sync**: when adding a pose or scene, update `.claude/rules/maskot-logo.md`, the pose table here,
  `/maskot` page, `AGENTS.md` progress notes if it belongs to a redesigned page.
- **Preview output goes to temp**, never commit PNGs; test accounts are `desain-qaN@t.id` and are deleted with a
  targeted script after screenshots.

---

## 15. Cheat sheet (commands)

```powershell
# typecheck / lint
npm run typecheck
npx eslint "src/components/MahaFlat.tsx" "src/components/MahaRig.tsx" "src/lib/maha-rig.ts" "src/lib/maha-rig.test.ts"

# unit tests (all / rig only)
npm test
npx vitest run src/lib/maha-rig.test.ts

# render pose contact sheet & rig timeline to temp
cmd /c "npx tsx scripts/maha-preview.tsx poses C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\poses.png < NUL"
cmd /c "npx tsx scripts/maha-preview.tsx frames C:\Users\Administrator\AppData\Local\Temp\1\opencode\maha\frames.png profile 0.1,0.3,0.5,0.8,1.0,1.45,2.1,3.0 < NUL"
```

Quick numbers: box 200×220 · rotate −4° · anchor (120,170) · body tilt pivot (102,184) · blink bottom line y=109 ·
eye centres x=84 / 120, y=100 · spark coords `SPARKS` · `POP_HIDDEN` 150 · `IDLE_AT` hello 4.2 / pop 1.25 / profile 2.8 / painting 2.7 · substep 1/240 s ·
frame dt cap 0.05 s · `startScale` 1.85 / 1.55 (< 230 px) · band widths: standard 124/170/190, profile & painting 134/212/240,
podium 112/160/176.


---

## 16. Appendix (2026-12-19): Profil ring level & avatar placeholder

- **Level ring** (`LevelRing` in `src/app/(app)/profil/page.tsx`): SVG 96x96, r=36, stroke 12, `--raised` track;
  `--flat-orange` arc with round caps, starts at top (`rotate(-90 48 48)`), `strokeDasharray = C C`,
  `strokeDashoffset = C - pct*C`, animated by `.ring-grow` in `globals.css`
  (`@keyframes ring-grow { from { stroke-dashoffset: var(--circ) } }`, 0.8 s `--ease-soft` 0.15 s backwards — same
  timing as `.bar-grow`). A second thin white (40% opacity) arc at r = 39.2 copies the highlight inside
  `.meter-fill::after` of the Dashboard Target-harian bar. Flat `bolt` icon centred on top. 0% = no arc (like the
  Dashboard meter); > 0 = min 6%. Neat trick: the inline style only sets `--circ: C`; the element keeps its final
  `stroke-dashoffset` attribute, so "Kurangi animasi" / reduced motion snaps to the final ring automatically.
- **Avatar placeholder** (`AvatarPicker`, `ProfileClient.tsx`): `--flat-amber` circle + `--maha-cap` (navy) initial,
  camera badge navy with white icon; white was "tumpah", `--maha-cream` was "kusam".


---

## 17. Appendix (2026-12-19): Avatar placeholder — Maha head pressed inside a white circle

- **Idea** (owner, reference: a Miku illustration pressed/clipped inside a frame): the no-photo avatar is
  **Maha pushed inside a white circle** — white background kept, **prerendered image**, no initials. Iterations
  guided by the owner:
  1. close-up face in white circle (scale 0.86, rotated −20°) → "terlalu besar, hanya wajah yang full";
  2. full body diagonal (scale 0.56, rotated −32°) → whole body visible but "miring";
  3. **current: upright Maha head** — "full muka maha ada mata sama mulutnya aja seperti sebelumnya tadi tapi
     dirapiin dan jangan miring". Only the head (ears, face with eyes + smile, cap), no arms/belly/legs, no tilt.
- **How the head-only upright source works** (`MahaFigure` in `MahaFlat.tsx`, new optional props, default false so
  rig/pages are untouched): `headOnly` skips the back/held arms, legs, arm group, belly and pose props (folder,
  exam sheet, camera, easel…); `level` omits the outer `rotate(-4 102 200)` wrapper so the face is level (the cap
  still has its own small built-in −8° tilt — that's part of the cap drawing). The body path, ears, face and cap
  render from the same reusable code as the mascot.
- **Source of truth**: `scripts/build-avatar.tsx` renders the chosen `MahaFigure` variant at static pose,
  strips `data-rig` / `data-shut` / animation classes, resolves CSS tokens from `globals.css`, and wraps it in a
  96×96 SVG: `<clipPath id="avatar-clip"><circle cx="48" cy="48" r="48"/></clipPath>`, white circle underneath,
  `<g clip-path>` → compose transform. Three outputs:
  - **Current main** → `public/avatar-maha.svg/.png` (256×256): `headOnly + level`, crop `full`,
    `translate(48 49) scale(0.68) translate(-102 -90)`. Face (eyes, smile) centred, both ears visible, cap fits with
    its tassel inside the rim; only tiny white gaps at the sides.
  - **Saved variant A** → `public/avatar-maha-face.svg/.png`: crop `closeup`, `translate(49 48) rotate(-20)
    scale(0.86) translate(-98 -91)` (tilted close-up).
  - **Saved variant B** → `public/avatar-maha-body.svg/.png`: crop `full`, `translate(48 48) rotate(-32)
    scale(0.56) translate(-102 -112)` (diagonal full body).
  - Tuning method: contact sheets rendered with sharp (scales 0.52–1.0, rotations, offsets, big + 64/40/28 px),
    open the PNG, pick the cleanest. Winners for the head: 0.68 / (102,90)→(48,49), close neighbours 0.66–0.70.
- **Component** (`src/components/Avatar.tsx`): `AVATAR_VERSION = 3`, `AVATAR_PLACEHOLDER = /avatar-maha.png?v=3`,
  `AVATAR_PLACEHOLDER_FACE`, `AVATAR_PLACEHOLDER_BODY` (saved variants). `<Avatar>` renders an `<img>` with
  `rounded-full bg-white object-cover` when `v` is empty; photos unchanged. `avatarTone(id)` stays as a no-op.
- **Review**: `/maskot` → "Avatar placeholder": current head at 112/64/40/28 px, on the orange band, on a TopBar
  card, then the two saved variants below a divider.
- **History**: initials → white ("tumpah") → `--maha-cream` ("kusam") → `--flat-amber` + navy initial ("kusam")
  → close-up face ("terlalu besar") → diagonal full body ("miring") → **upright head** (current).
