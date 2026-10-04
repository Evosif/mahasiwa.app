import { api } from "./fetcher";
import { HAS_SEMESTER } from "./onboarding";

/** Jawaban kenalan (onboarding). Dipakai form kenalan, penyimpanan draf, dan halaman /onboarding. */
export type Answers = {
  name: string;
  university: string;
  universityCode: string;
  program: string;
  level: string;
  semester: string;
  field: string;
  goals: string[];
  examTypes: string[];
  struggles: string[];
  interests: string[];
  dailyMinutes: number;
  studyTime: string;
  styles: string[];
  tone: string;
};

export const EMPTY_ANSWERS: Answers = {
  name: "", university: "", universityCode: "", program: "", level: "", semester: "", field: "",
  goals: [], examTypes: [], struggles: [], interests: [], dailyMinutes: 0, studyTime: "", styles: [], tone: "",
};

/** Layar kenalan berurutan (semester hanya untuk D3/S1/S2, account hanya untuk tamu). */
export type StepKey =
  | "welcome" | "name" | "level" | "semester" | "field" | "goals" | "exam" | "struggles" | "interests" | "daily" | "time" | "styles" | "tone" | "plan" | "account";

export const STEP_ORDER: readonly StepKey[] = [
  "welcome", "name", "level", "semester", "field", "goals", "exam", "struggles", "interests", "daily", "time", "styles", "tone", "plan", "account",
];

/** Nama layar untuk dasbor admin (/admin/onboarding). */
export const STEP_LABELS: Record<StepKey, string> = {
  welcome: "Sambutan", name: "Nama & kampus", level: "Jenjang", semester: "Semester", field: "Bidang", goals: "Tujuan",
  exam: "Bentuk ujian", struggles: "Hambatan", interests: "Minat", daily: "Target harian", time: "Waktu belajar",
  styles: "Gaya penjelasan", tone: "Gaya bahasa", plan: "Rencana belajar", account: "Buat akun",
};

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 20).map((x) => x.slice(0, 40)) : []);

/** Isi jawaban dianggap tidak tepercaya (draf bisa rusak/diubah, kiriman pelacakan dari mana saja): tiap kolom dipaksa ke tipenya. */
export function sanitizeAnswers(raw: Record<string, unknown>): Answers {
  const text = (k: keyof Answers) => (typeof raw[k] === "string" ? (raw[k] as string).slice(0, 120) : "");
  return {
    name: text("name"), university: text("university"), universityCode: text("universityCode"), program: text("program"),
    level: text("level"), semester: text("semester"), field: text("field"),
    goals: strings(raw.goals), examTypes: strings(raw.examTypes), struggles: strings(raw.struggles), interests: strings(raw.interests),
    dailyMinutes: typeof raw.dailyMinutes === "number" && Number.isFinite(raw.dailyMinutes) ? raw.dailyMinutes : 0,
    studyTime: text("studyTime"), styles: strings(raw.styles), tone: text("tone"),
  };
}

/**
 * Draf jawaban kenalan untuk pengunjung yang belum punya akun (mis. dari tautan Instagram): disimpan di
 * localStorage perangkat ini, lalu dikirim ke server setelah daftar/masuk. Kata sandi tidak pernah disimpan.
 */
const KEY = "mhs_onboarding_draft";

export type Draft = { a: Answers; step: string };

export function loadDraft(): Draft | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!parsed || typeof parsed !== "object" || !parsed.a || typeof parsed.a !== "object") return null;
    return { a: sanitizeAnswers(parsed.a), step: typeof parsed.step === "string" ? parsed.step : "" };
  } catch {
    return null;
  }
}

export function saveDraft(a: Answers, step: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ a, step }));
  } catch {}
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** Badan permintaan `POST /api/onboarding` (semester hanya untuk jenjang kuliah). */
export const answersBody = (a: Answers) => ({ ...a, semester: HAS_SEMESTER.includes(a.level) ? a.semester : null });

// --- Pelacakan tamu (dasbor admin /admin/onboarding)

const GID_KEY = "mhs_guest_id";
const NO_TRACK_KEY = "mhs_no_track";

/** Kode acak anonim untuk satu tamu di perangkat ini (bukan identitas); kosong bila penyimpanan browser tidak bisa dipakai. */
export function guestId() {
  try {
    let id = localStorage.getItem(GID_KEY);
    if (!id || !/^[A-Za-z0-9-]{16,64}$/.test(id)) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(GID_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/** Setelah tamu punya akun, kode dibuang supaya orang lain di perangkat yang sama dihitung sebagai tamu baru. */
export function resetGuestId() {
  try {
    localStorage.removeItem(GID_KEY);
  } catch {}
}

/** Mode uji: buka /onboarding?tes=1 sekali di perangkat ini supaya kunjungan pemilik tidak tercatat (?tes=0 menyalakan lagi). */
function trackingOff() {
  try {
    const flag = new URLSearchParams(location.search).get("tes");
    if (flag === "1") localStorage.setItem(NO_TRACK_KEY, "1");
    if (flag === "0") localStorage.removeItem(NO_TRACK_KEY);
    return localStorage.getItem(NO_TRACK_KEY) === "1";
  } catch {
    return false;
  }
}

export type TrackEvent = "open" | "step" | "account-attempt" | "account-error";

/**
 * Laporkan kemajuan tamu ke `POST /api/onboarding/track` (tanpa login): layar yang dicapai + jawaban sejauh ini + asal
 * kunjungan. Tidak pernah mengganggu kenalan bila gagal, dan tidak mengirim kata sandi/email.
 */
export function trackGuest(event: TrackEvent, data: { step?: string; answers?: Answers; error?: string } = {}) {
  try {
    if (trackingOff()) return;
    const gid = guestId();
    if (!gid) return;
    const q = new URLSearchParams(location.search);
    const w = window.innerWidth;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const body = {
      gid,
      event,
      ...data,
      meta: {
        ref: document.referrer.slice(0, 300),
        landing: (location.pathname + location.search).slice(0, 200),
        utm: { source: q.get("utm_source") ?? "", medium: q.get("utm_medium") ?? "", campaign: q.get("utm_campaign") ?? "" },
        device: w < 640 ? "hp" : touch && w < 1280 ? "tablet" : "desktop",
        standalone: window.matchMedia("(display-mode: standalone)").matches,
        lang: navigator.language ?? "",
      },
    };
    fetch("/api/onboarding/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
  } catch {}
}

/**
 * Setelah daftar/masuk: kirim draf ke akun. Akun yang sudah selesai kenalan tidak ditimpa (server membalas `skipped`).
 * true = profil sudah beres (draf terpakai atau dibuang), false = tidak ada draf atau belum lengkap.
 */
export async function applyDraft() {
  const draft = loadDraft();
  if (!draft) return false;
  try {
    await api("/api/onboarding", { json: { ...answersBody(draft.a), keepExisting: true, gid: guestId() } });
    clearDraft();
    resetGuestId();
    return true;
  } catch {
    return false;
  }
}
