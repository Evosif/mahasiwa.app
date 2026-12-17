<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/logo-light.png">
    <img src="docs/logo-light.png" alt="mahasiswa.app" width="360">
  </picture>
</p>

<p align="center">
  <b>AI-powered study platform for Indonesian university students across all majors.</b><br>
  An Indonesian edtech startup product — <a href="https://mahasiswa.app">mahasiswa.app</a>
</p>

Upload your course material (PDF, DOCX, PPTX, TXT, Markdown, photos/scans, YouTube videos, or pasted text), and AI turns it into chaptered notes, mind maps, term explanations, flashcards, quizzes, exam questions, and Quick Summaries — personalized to each student's learning profile.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com)

## Features

**Learning from your material**
- **Materials** — upload up to 5 files (100 MB per file; audio max. 25 MB) or paste a YouTube link (subtitle transcript) → AI builds a chapter outline and writes notes for each chapter, including key terms and an auto-generated title
- **Chapter notes** — Notion-style editor (`/` menu, selection → Ask AI / Edit with AI), Quick / Standard / Complete note modes, AI chapter revision, and a "Report an error" button
- **Mind Map, Terms, Chat** — per-chapter concept map (drag to rearrange, fullscreen, PNG download), glossary with "Understand deeper", AI tutor for the whole material or a single chapter
- **Practice** — Flashcards (SM-2), Quizzes (multiple choice, true/false, fill-in-the-blank), Essay Exam Questions graded by AI, Quick Summary
- **Document** — original file preview (PDF, Office, slides, photos, YouTube videos) with PDF export
- **Share notes** — public read-only links for selected chapters/flashcards

**Everything else**
- **Exam Prediction** — predicted exam questions + answer keys generated from past exam papers
- **Courses** — group materials and set exam dates (countdown on the Dashboard)
- **Progress** — streak, XP, levels, Leaderboard (personal & campus), Focus Timer
- **Account** — email sign up / login, "Continue with Google" (optional), forgot/reset password, profile photo, account deletion
- **Admin** (`/admin`) — usage statistics, user moderation, error reports, guest onboarding demographics & analytics

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · MongoDB (Mongoose 9) · TipTap 3 · KaTeX · zod · Vitest

| AI task | Provider |
| --- | --- |
| Fast: outline & chapter notes, quizzes, material exam questions, mind maps, Quick Summary | **Groq** (`openai/gpt-oss-120b`), DeepSeek fallback |
| Tutor/chat, answer grading, term explanations, exam predictions | **Nous** (`deepseek/deepseek-v4.1-flash`, fallback `deepseek-v4-flash`) |
| Document & image OCR | **Mistral OCR** |
| Audio recordings | **Groq Whisper** |

Local data is stored on disk: database in `./data/db`, uploaded files in `./storage/uploads`.

## Getting Started

```bash
npm install
cp .env.example .env.local     # fill in NOUS_API_KEY and AUTH_SECRET
npm run setup:db               # (Windows, once) download portable MongoDB into ./.local
npm run dev                    # starts local MongoDB if needed, then the web app → http://localhost:3000
```

If MongoDB is already installed on your system, skip `setup:db` — the MongoDB on your PATH is used. `npm run db` starts MongoDB only.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local MongoDB (if needed) + Next.js dev server |
| `npm run db` | Local MongoDB only |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests for pure functions in `src/lib` |
| `npm run build` / `npm start` | Production build / run |

Other scripts in `scripts/`: `seed-leaderboard-demo.mjs` (demo leaderboard accounts, local MongoDB only; `--remove` to undo), `update-campus-data.py` (refresh `src/data/campuses.json` from PDDikti data), `eval/` (cross-major AI note quality fixtures).

## Configuration (`.env.local`)

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | default `mongodb://127.0.0.1:27017/mahasiswa_app` |
| `NOUS_API_KEY` | Nous Portal API key (`sk-nous-…`) |
| `AI_BASE_URL` | `https://inference-api.nousresearch.com/v1` |
| `AI_MODEL` / `AI_FALLBACK_MODEL` | default `deepseek/deepseek-v4.1-flash` / `deepseek/deepseek-v4-flash` |
| `GROQ_API_KEY` | Groq API key (fast features & transcription) |
| `GROQ_MODEL` | default `openai/gpt-oss-120b` |
| `GROQ_WHISPER_MODEL` | default `whisper-large-v3-turbo` |
| `MISTRAL_API_KEY` | Mistral API key for document & image OCR |
| `MISTRAL_OCR_MODEL` | default `mistral-ocr-latest` |
| `AUTH_SECRET` | random string ≥ 32 chars used to sign sessions & Office viewer tokens — required in every environment; `npm run dev` generates it automatically if missing |
| `APP_URL` | public origin (required in production): Microsoft Office viewer, password reset links, sitemap, preview images |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | "Continue with Google" (optional; empty = button hidden). Authorized redirect URI: `<APP_URL>/api/auth/google/callback` |
| `RESEND_API_KEY` / `EMAIL_FROM` | "Forgot password" email via Resend; empty = users are asked to contact the admin |
| `RESET_EMAIL_DAILY_LIMIT` | total reset emails allowed per day (default 100) |
| `CONTACT_EMAIL` | contact shown on the Privacy Policy & Terms of Service |
| `TRUSTED_PROXY` | set to `1` only in production behind a trusted reverse proxy (reads the client IP from the last `X-Forwarded-For` entry) |

## API

All endpoints live under `/api`. Error responses have the shape `{ "error": "message" }` with the matching HTTP status (400/401/403/404/409/413/429/500).

**General rules**
- Authenticated endpoints use the login cookie (JWT) and are wrapped in `withAuth`: they require login, validate the `id` parameter, and rate-limit requests per user (**120/min**; GET is also 120/min). POST requests to `/api/chat`, `/api/exam-predictions`, and `/api/materials` are limited more strictly: **12/min** and **300/day**.
- Public endpoints require no session (auth, campuses, guest onboarding analytics, token-signed Office viewer files).
- Material upload: max. 5 files × 100 MB (audio max. 25 MB per file); exam predictions: max. 10 files × 100 MB.
- AI work runs in the background (`after`): creation endpoints return an `id`, then progress is polled via the matching `GET` endpoint.

### Auth & public endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Sign up with email & password (`{ email, password }`, password ≥ 8 chars) |
| `POST` | `/api/auth/login` | Log in (`{ email, password }`) |
| `POST` | `/api/auth/logout` | Log out (clears the session cookie) |
| `GET` | `/api/auth/logout` | Clear the cookie and redirect to `/login` (used when a session is revoked) |
| `POST` | `/api/auth/forgot` | Send a password reset link email (`{ email }`); response is always identical |
| `POST` | `/api/auth/reset` | Set a new password from a token (`{ token, password }`) and sign in |
| `GET` | `/api/auth/google` | Start Google OAuth (`?from=/login\|/register\|/onboarding&next=…`) |
| `GET` | `/api/auth/google/callback` | Google OAuth callback |
| `GET` | `/api/campuses` | Search the campus list (`?q=`) |
| `POST` | `/api/onboarding/track` | Guest onboarding analytics (`{ gid, event, step?, answers?, error?, meta? }`) |
| `GET` | `/api/office/[token]/[name]` | DOCX/PPTX file for the Microsoft Office viewer (signed token) |

### Materials & notes

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/materials` | Create a material (multipart: `files`/`file`, `text`, or `youtube`; `subject` required; `mode`/`tone`/`language` optional) → `{ id }`; notes are written in the background |
| `GET` | `/api/materials/[id]` | Processing status (`status`, `progress`, `error`, `title`) |
| `PATCH` | `/api/materials/[id]` | Mark a chapter as read (`{ readChapter }`) or edit title/course (`{ title?, subject? }`) |
| `DELETE` | `/api/materials/[id]` | Delete the material with its chapters, quizzes, flashcards, chats, mind maps, terms, and files |
| `POST` | `/api/materials/[id]/retry` | Reprocess the material ("Try again" / "Regenerate all notes") |
| `GET` | `/api/materials/options` | Course list + initial "Note Settings" options |
| `PUT` | `/api/materials/[id]/chapters` | Reorder / rename / add / remove chapters (`{ chapters: [{ from, title }] }`) |
| `PATCH` | `/api/materials/[id]/chapters/[n]` | Save chapter body (`{ title?, body }`) with conflict detection |
| `POST` | `/api/materials/[id]/chapters/[n]` | Rewrite a chapter with AI (`{ feedback? }`) |
| `POST` | `/api/materials/[id]/chapters/[n]/revise` | "Edit with AI" on selected text (`{ text, instruction }`) → `{ markdown }` |
| `GET` / `PATCH` | `/api/materials/[id]/share` | Read/update shared content (`{ chapters?, flashcards? }`) |
| `GET` | `/api/files/[id]` | Original material file (`?f=<n>` for multi-file materials) |
| `GET` | `/api/files/[id]/media` | Image inside a PPTX slide (`?f=<file>&p=…`) |
| `GET` | `/api/youtube/preview` | Preview video title & channel (`?id=<videoId>`) |

### Study & practice

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/materials/[id]/mindmap` | Chapter mind map (`{ chapter, force? }`) → `{ tree }` |
| `POST` | `/api/materials/[id]/terms` | "Understand deeper" for one term (`{ term }`) |
| `POST` | `/api/materials/[id]/summary-sheet` | Quick Summary (`{ force? }`) → `{ md }` |
| `POST` | `/api/materials/[id]/predictions` | Generate 8 predicted essay questions for the material |
| `POST` | `/api/materials/[id]/predictions/[i]/answer` | Model A-grade answer for question `i` → `{ answer }` |
| `POST` | `/api/materials/[id]/predictions/[i]/check` | Grade an essay answer (`{ answer }`) |
| `POST` | `/api/materials/[id]/quiz` | Create a quiz (`{ count, difficulty, type: "pg"\|"bs"\|"isian", chapters }`) → `{ id }` |
| `POST` | `/api/quiz/[id]/attempt` | Grade quiz answers (`{ answers: (number\|string)[] }`) |
| `POST` | `/api/quiz/[id]/cards` | Turn wrong answers into flashcards (`{ indices }`) |
| `POST` | `/api/materials/[id]/flashcards` | Generate AI flashcards (`{ count, replace? }`) → latest deck |
| `POST` | `/api/flashcards` | Add a manual card (`{ materialId, front, back, topic? }`) |
| `PATCH` / `DELETE` | `/api/flashcards/[id]` | Edit / delete a card |
| `POST` | `/api/flashcards/[id]/review` | Review a card with SM-2 (`{ grade: 0–3 }`) → `{ dueAt, interval }` |

### AI Chat

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/chat` | Send a tutor message (`{ message, threadId?, materialId?, chapter? }`); responds with a text stream + `X-Thread-Id` header |
| `GET` | `/api/chat/[id]` | Conversation content (`{ title, messages }`) |
| `DELETE` | `/api/chat/[id]` | Delete a conversation |

### Exams & courses

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/exam-predictions` | Create predictions from past exam papers (multipart: `files`, `text`, `title`, `subject`, `examType`, `count`, `notes`, `materialId`) → `{ id }` |
| `GET` / `DELETE` | `/api/exam-predictions/[id]` | Processing status / delete prediction set |
| `POST` | `/api/exam-predictions/[id]/retry` | Reprocess predictions |
| `GET` / `POST` | `/api/courses` | List / add a course (`{ name }`) |
| `PATCH` / `DELETE` | `/api/courses/[id]` | Rename / delete a course (materials are kept) |
| `PUT` | `/api/courses/[id]/exam` | Set the exam date (`{ date: "YYYY-MM-DD", label }`) or clear it (`{ date: null }`) |

### Profile & misc

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/onboarding` | Save onboarding answers (profile & learning preferences) |
| `PATCH` / `DELETE` | `/api/profile` | Update name/campus / permanently delete the account (password or email confirmation required) |
| `POST` / `DELETE` | `/api/profile/avatar` | Upload / remove profile photo (JPG/PNG/WEBP, max. 1 MB) |
| `PUT` | `/api/profile/password` | Change password (current password required; other devices are signed out) |
| `PUT` | `/api/profile/privacy` | Privacy settings (`{ boardOptOut }`) |
| `GET` | `/api/avatar/[id]` | Fetch a profile photo (access-controlled) |
| `POST` | `/api/reports` | "Report an error" on notes or questions |
| `POST` | `/api/track` | Active time & page view heartbeat (`{ path, sec, view?, device?, pwa? }`) |

### Admin

Available only to accounts in `ADMIN_EMAILS`; everyone else receives 404.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/admin/pengguna/[id]` | User actions: `blokir`, `buka-blokir`, `paksa-keluar`, `sembunyikan`, `catatan`, `internal`, `reset-sandi` |
| `GET` | `/api/admin/pengguna/ekspor` | Export the user list (CSV) matching current filters |
| `GET` | `/api/admin/onboarding/ekspor` | Export guest onboarding data (CSV) |
| `PATCH` | `/api/admin/laporan/[id]` | Mark a report resolved / reopen (`{ resolved }`) |

## Production Deployment

1. **Server:** run on a VPS/container with a **persistent disk** (uploads live in `storage/uploads`) and a **single instance** (rate limits & caches are in memory). Serverless platforms like Vercel don't fit without moving files to object storage.
2. **Database:** production MongoDB (e.g. Atlas) in `MONGODB_URI`, with daily backups.
3. **Required env:** `AUTH_SECRET` (≥ 32 random chars), `APP_URL` (https), `NOUS_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`; recommended: `RESEND_API_KEY` + `EMAIL_FROM` and `CONTACT_EMAIL`.
4. **Build & run:** `npm ci && npm run build && npm start` behind HTTPS (reverse proxy such as Caddy/Nginx; forward `X-Forwarded-For`/`Host`) and set `TRUSTED_PROXY=1`. Upload limit is 100 MB per file (max. 5 files per material = 500 MB): raise the reverse proxy body limit too (e.g. `client_max_body_size 512m;` in Nginx).
5. **After launch:** open `/admin` with an admin account (`ADMIN_EMAILS` in `src/lib/admin.ts`), mark test accounts as "test account", and check `/privasi`, `/ketentuan`, `/lupa-sandi`, and link previews in WhatsApp.
6. **Speed up indexing (Bing/Yandex):** submit URLs via IndexNow — the key is in `public/indexnow-<key>.txt`:
   `curl -X POST https://api.indexnow.org/indexnow -H "Content-Type: application/json" -d '{"host":"mahasiswa.app","key":"<key>","keyLocation":"https://mahasiswa.app/<key>.txt","urlList":["https://mahasiswa.app/"]}'`.
   Google doesn't use IndexNow; for Google, a sitemap + Search Console is enough.

## Project Structure

```
src/app/page.tsx      landing page
src/app/(auth)        login, register, lupa-sandi, reset-sandi
src/app/(app)         dashboard, materi/[id]/…, ujian, mata-kuliah, flashcard, cari, streak, leaderboard, profil
src/app/(admin)       admin dashboard (/admin, ADMIN_EMAILS only; everyone else gets 404)
src/app/(legal)       privasi, ketentuan (privacy policy, terms of service)
src/app/onboarding    guest onboarding
src/app/bantuan       Help Center (content in src/lib/help.ts)
src/app/b/[token]     publicly shared notes (no login)
src/app/api           route handlers (see the API section above)
src/components        shared components (ui.tsx, Modal, Dropdown, Markdown, Mascot, …); landing/ for the landing page; mindmap/ for the Mind Map viewer
src/lib               ai.ts (Groq/Nous + fallback), study/ (all AI study features), chapters.ts, extract.ts (OCR), xp.ts, auth.ts, api.ts (withAuth)
src/models            Mongoose schemas
src/proxy.ts          login check, public route allow-list, and CSP
scripts/              dev server, local MongoDB, data scripts, AI quality fixtures
docs/                 user testing guide, README logo assets
backup/               removed features/logo backups (.txt, excluded from builds)
```

Notes for AI assistants live in `AGENTS.md` (general rules) and `.claude/rules/` (per-feature details).

## License & Copyright

**Proprietary — All rights reserved.** mahasiswa.app is an Indonesian edtech startup product. All source code, designs, logos, mascot assets, text, and other assets in this repository are the exclusive property of **mahasiswa.app**.

No part of this repository may be copied, modified, distributed, sold, or used — for commercial or non-commercial purposes — without prior written permission from the owner.

© 2026 mahasiswa.app. All rights reserved. For licensing or partnership inquiries: [support@mahasiswa.app](mailto:support@mahasiswa.app).
