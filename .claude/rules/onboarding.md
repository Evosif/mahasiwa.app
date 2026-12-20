---
paths:
  - "src/app/**/onboarding/**"
  - "src/lib/onboarding*.ts"
  - "src/lib/guest-onboarding.ts"
  - "src/lib/admin-guests.ts"
  - "src/models/GuestOnboarding.ts"
---

# Onboarding without an account ("Kenalan")

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there.

## Flow (`/onboarding`, 2026-09-30)
The owner puts `mahasiswa.app/onboarding` in the Instagram link, so guests must be able to answer before having an account.
- **Choosing an answer never advances the screen automatically.** It used to jump on single-choice questions, Duolingo-style; owner: "weird, I pick a level and it goes to next by itself". Every screen, single or multiple choice, advances only through the "Lanjut" button.
- `/onboarding` is in `PUBLIC` in `src/proxy.ts`. Guests answer first; answers are kept temporarily in `localStorage` (`mhs_onboarding_draft`, `src/lib/onboarding-draft.ts`; the password is never stored; it resumes automatically on reload, on the screen the user was on. Opening the welcome screen alone creates no draft, but going back to it updates an existing draft, so a reload there stays on the welcome screen).
- **SEO (2026-10-08):** `/onboarding` has `robots: { index: false }` in its metadata and is NOT in `sitemap.ts` (utility screen, not search content). It must also stay OUT of `robots.txt` `disallow`, a robots.txt block prevents Google from reading the page-level noindex, and a bare URL can then still appear in results (see `src/app/robots.ts`).
- The last screen `account` offers "Lanjutkan dengan Google" (when configured; see "Google sign-in" in §10 of `AGENTS.md`) or email + password (`Onboarding guest`), and calls `/api/auth/register` and `/api/onboarding`.
- **The server stays the only writer:** there is no public write endpoint. `POST /api/onboarding` accepts `keepExisting: true` (an already-`onboarded` account is not overwritten; the reply is `skipped`).
- `AuthForm` (Masuk and `/register`) calls `applyDraft()`, so guests who pick "Masuk" or use the normal register page still carry their answers.
- `/onboarding?edit=1` (from Profil) still requires login. The guard in `(app)/layout.tsx` (`!onboarded` → `/onboarding`) stays as a safety net if the draft is lost.
- `/api/campuses` is now public (limit 600/min per IP).

## Redesign v3 (2026-12-20, branch `redesign-jingga`): poster screens
Owner: v2 was "hanya improve UI yang sebelumnya, bukan REDESIGN sesuai gaya baru kita" (check the moodboard in AGENTS.md §15.2). v3 rebuilds every screen as a **poster** like the mood-tracker reference (solid color, giant character, heavy uppercase type) and the landing v9 panels. Same flow, answers, draft, tracking and account logic (`Onboarding.tsx`, `Choices.tsx`, `PosterHead.tsx`, `layout.tsx` loads Rubik like the landing).
- **One column on every width** (`max-w-xl`): poster on top (phone = full bleed with round bottom corners; from `sm` a rounded card), content below. **Button:** phone = fixed full-width bar at the bottom (thumb reach); desktop = normal button under the content, right-aligned (owner: the full-width bar "cocoknya buat mobile").
- **Welcome:** orange poster with "KITA MULAI / DARI KAMU." and Maha `wave` close-up (scene `hello`) rising from its bottom edge; below: "Jawab beberapa pertanyaan singkat, biar Maha tahu cara belajarmu."
- **Question poster:** back + white progress bar inside the poster, optional small greeting ("Salam kenal, Adi!", "Terakhir!"), short uppercase title (`poster-title`, Rubik 800, 26/32px), Maha's upright head peeking from the bottom-right edge with two paws on the edge (`PosterHead`). Colors rotate orange → blue → green per screen (`POSTER`); the hint line sits under the poster. **Maha is part of the flow, thought as key animation** (owner: "pikir key animation dulu, seperti menyapa di Dashboard"; rig scene `peek` + `react()` in `maha-rig.ts`, tested):
  1. entrance: only cap & ears peek over the edge, head tilting left/right;
  2. rises until the eyes show and glances up-left at the question title;
  3. double blink ("ha? hm?", reading);
  4. looks down at the answers, then calm idle;
  5. **picking an answer** → glances at the options, small nod + blink ("oke, dicatat");
  6. **next/back** → ducks behind the poster edge, the poster color changes while hidden, then pops up again and blinks (tilt follows the direction).
- **Daily target = clock dial** (`DailyDial`, owner: "slider putar jam"): orange arc from 12 o'clock (60 min = full turn), drag or tap anywhere on the dial, snaps to 10/20/30/60, big number in the middle, "Normal · target 40 XP sehari" below; keyboard arrows (role slider). Rejected before: 1–4 rising bars ("provider wifi"), rows with number badges.
- **Study time = sky scene** (`TimeSlider` + `SkyBody`): a 5-stop rail with a draggable icon knob; the **poster becomes that sky** (morning/noon blue, afternoon orange, night navy) and the sun/moon moves behind Maha (sunrise at the bottom edge, noon above his cap, sunset at the right edge, moon + stars at night), so the poster, Maha and the answer are one scene, not "a header with text and a mascot because that's our brand". Rejected before: rows with time icons.
- Other answers keep v2's controls: rows (`ChoiceRow`), chips (`ChoiceChip`), semester number tiles, tone cards with a sample bubble; name/account fields = `popupLabel` + 48px fields.
- **Plan:** orange poster with "Rencanamu siap, {nama}!", the minutes as a giant number ("20 / MENIT SEHARI", like the Duolingo streak screen) and Maha `plan` (hugging a calendar); below one card with the XP target and the study time.
- Verified with headless Chrome at 390 and 1280 px, light and dark, all five skies.

## Redesign v2 (2026-12-20, replaced by v3 the same day; history)
Owner: "redesign onboard secara keseluruhan, maha nya juga, ini masih peninggalan desain lama". Same flow, steps, answers, draft, tracking and account logic; only the look changed (`Onboarding.tsx`, `Choices.tsx`, `MahaAvatar.tsx`).
- **Welcome:** no progress bar; "Sudah punya akun? Masuk" top right (guests). Centered column `max-w-md`: an orange card (`bg-primary text-on-primary`, 220/236px, like the Dashboard band) with Maha v7 `wave` close-up rising from its bottom edge (rig scene `hello`), then the title **"Kita mulai dari kamu."** (26/30px) and "Jawab beberapa pertanyaan singkat, biar Maha tahu cara belajarmu." "Ayo mulai" stays in the bottom bar like every step. **Rejected the same day:** a full-screen orange panel with a giant Maha ("di desktop kegedean"), the title "Hai, aku Maha!" ("overused"), and "Ceritain dulu tentang kamu, ya." + "Beberapa pertanyaan singkat, biar catatan, contoh, dan latihan soalnya menyesuaikan cara belajarmu." ("jelek").
- **Questions:** Maha v7's upright head (`headOnly level`) inside a light orange circle (`--primary-soft`) beside a chat bubble; the circle clips only the bottom, so the ears and cap stick out and the head rises out of the circle on entry (rig scene `pop`). The same component stays mounted across questions and **nods** (`rig.nod()`) each time the question changes; eyes follow the cursor on desktop. 60px phone / 80px desktop (`MahaAvatar.tsx`). The bubble = bold question title (17.5/19px) + optional one-line muted hint ("Boleh pilih lebih dari satu."). The owner first called this head "agak aneh"; a full-body standing Maha (pose `stand`, removed from the code) replaced it for an hour, then the owner asked to put the head back ("kembalikan aja seperti sebelumnya").
- **Answers, no emoji:** single-choice lists = full-width rows (`ChoiceRow`, white card + `.choice-tile` lip, orange border/lip/label + round check when picked; multi = square check); long lists (field, goals, exam, struggles, interests) = pill chips (`ChoiceChip`, picked = solid orange like `CourseChips`); semester = 2×2 number tiles ("1–2", "3–4", "5–6", "7+"); daily target = rows with a number badge ("10 menit") + "Target 20 XP sehari"; study time = rows with new flat icons `pagi` / `siang` / `sore` / `malam` / `larut`; tone = two cards with a sample sentence in a bubble. **Same layout on phone and desktop** (owner: "jangan asal ubah layout kolom ke baris, pikirkan UX-nya"): one column of thumb-sized rows, action always in the bottom bar. **Rejected:** daily-target tiles with 1–4 rising bars ("lu pikir provider wifi").
- **Name & account fields:** uppercase `popupLabel` + 48px fields (`popupField` on `bg-card`), "opsional" on the right of optional labels; `CampusField big`.
- **Plan:** `PageBand pose="plan"` ("Rencanamu siap, {nama}!" + one line) with Maha v7 `plan` (hugs a red desk calendar with orange/green day squares, other paw on the hip), then one card with three numbers (flat `target` minutes/day, `bolt` XP/day, the study-time icon) and "Bisa diubah kapan saja di Profil.".
- Steps slide in from the right (back = from the left), `step-in-right` / `step-in-left`. No `app-glow` background. Verified at 1280 and 390 px, light and dark.

## Look, Duolingo style (2026-10-05, replaced by v2 above; history)
Owner: "redesign onboarding like Duolingo, responsive, and good at attracting users". Checked with `tsc`/`eslint` only; the owner has judged the welcome screen (see the rejections below) but not yet the plan and question screens.
- **Shell like Duolingo:** the top row and the bottom bar are wider (`max-w-5xl`) than the content column (`max-w-2xl`), so the progress bar is long and the button sits at the right. Bottom button: full width on phones, auto width (min 165px) from `sm`; "Boleh dilewati" sits at the far left of the bar.
- **Welcome:** no logo and no progress bar; guests only get the link "Sudah punya akun? Masuk" at the top right. Centered: bubble "Hai! Aku Maha, teman belajarmu." → `greet` mascot at `xl`, nothing else. The "Ayo mulai" button stays in the bottom bar like every other step.
- **Mascot name = "Maha"** (`MASCOT_NAME` in `src/lib/site.ts`, 2026-10-05; the owner asked for the mascot to have a name, the agent picked it, the owner hasn't confirmed it yet). Only the welcome bubble uses it; the AI identity in `RULES` is unchanged.
- **Rejected on the welcome screen 2026-10-05, do not repeat:** the landing headline "Pahami materi kuliahmu, bukan sekadar hafal." + the hero paragraph below the mascot ("not needed"); a mascot bigger than `xl` (≈ 200px was "too big and not like Duolingo"); the `Logo` header ("the mahasiswa.app logo isn't needed").
- **Questions:** back arrow (✕ = cancel when editing from Profil) + a 16px progress bar with a light stripe on the fill. Answer choices (`CHOICE*`): 2px border + a "3D" base made with `box-shadow` (not a thicker bottom border, so the card height doesn't change when pressed); selected = `primary-soft` fill, orange border, base, and label. The interest pills use the same classes.
- **Polish (2026-10-05):** every screen change scrolls back to the top (long lists like interests left the next screen mid-scroll); on desktop, Enter = "Lanjut" on choice screens only (`CHOICE_STEPS`; the name/account screens handle Enter themselves, and Enter on a focused button/link/input is untouched); the question bubble is capped at `max-w-xl`; the interest pills get `pointer-coarse:py-3` (≥44px touch target).
- **Plan (redone 2026-10-10, owner: "ringkas / minimalis dan wow untuk mobile"):** bubble + `plan` mascot (`xl`) centered (holds a checklist sheet; `deal` thumbs-up replaced 2026-10-10), then **one white card** with an orange border and orange 3D base (`CHOICE` + `border-primary bg-card shadow-[0_3px_0_var(--primary)]`, no fill, a `primary-soft` fill on a card this big was judged heavy; the `CHOICE_ON` fill version was "lumayan tapi masih jelek"), `pop-in`, holding the three targets in one row (`30 · menit/hari`, `60 · XP/hari`, `Siang · 10.00–15.00`; numbers orange `CountUp`, no divider lines), then one closing sentence. **No recap list**: the user just answered everything screen by screen. Rejected versions, do not repeat: colored frame with an inner `bg-card` panel; solid icon tiles + bold title/grey value rows; `IconChip` rows; three solid-color stat tiles + `Badge` pills; earlier, thin-line icons in dim circles.
- **Solid fills are tokens** (`SOLID`: `bg-<tone> text-paper`; orange = `bg-primary text-on-primary`). In dark mode the fills are light, so the label uses the page color; contrast ≥ 4.6:1 in both themes. No hardcoded colors.
- **Replaced on the plan screen** (owner: "too ugly", no detail given): the "TARGET HARIAN" card with an XP pill + rows of thin-line icons in dim `IconChip` circles.

## Landing CTAs
"Daftar Gratis" / "Mulai Belajar" point to `/register` (changed 2026-10-01 at the owner's request: sign up first via Google/email, then get to know the app as a signed-in user; new accounts are redirected to `/onboarding` automatically). **Only the Instagram link** goes straight to `/onboarding`.
Consequence: `/admin/onboarding` only measures that Instagram path; people who register via `/register` and quit before finishing onboarding appear as users with `onboarded: false`.

## Guest analytics (owner asked for complete data, 2026-09-30)
- Each guest = one `GuestOnboarding` document (`src/models/GuestOnboarding.ts`; anonymous random code `gid` in `localStorage` `mhs_guest_id`). It is filled by `trackGuest()` (`onboarding-draft.ts`) through `POST /api/onboarding/track` (public; writes only its own document; every field is validated/truncated with `sanitizeAnswers`; per-IP limit + new-guest creation 200/hour/IP; **the IP is not stored**).
- **What it records:** screens reached (`stepAt`, first-seen time per screen), last answers (including typed name and campus, also for those who never sign up), origin (utm_source → referrer → in-app browser such as Instagram; `sourceOf` in `src/lib/guest-onboarding.ts`), device, PWA, language, visit count, sign-up attempts + their errors.
- `POST /api/onboarding` links the guest to the account (`linkGuest`): `outcome` "daftar" = a new account that uses the answers, "masuk" = an existing account, answers discarded.
- Guests who never get an account are deleted automatically after 1 year (TTL index, only `linked:false`). `deleteAccount` deletes the linked record.
- **Dashboard `/admin/onboarding`** ("Kenalan Tamu", Analisa menu; `[id]` = one guest's detail, `/api/admin/onboarding/ekspor` = full CSV, helper `src/lib/admin-guests.ts`): KPIs, trend, per-screen funnel (reached / dropped here / median time on screen), traffic source + conversion per source, guest answers per question, status-labelled guest list.
- **Owner's own visits:** open `/onboarding?tes=1` once on that device so it isn't recorded (`?tes=0` turns it back on).
- `/privasi` already describes this data collection; **change both together**.
