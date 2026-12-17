import "server-only";

/**
 * Transkrip video YouTube dari subtitle yang sudah ada (buatan pengunggah atau otomatis), tanpa API key.
 * Caranya sama dengan youtube-transcript-api: ambil kunci InnerTube dari halaman video, minta data pemutar sebagai
 * klien ANDROID (tautan subtitle-nya bisa diunduh tanpa token tambahan), lalu unduh XML subtitle.
 * YouTube bisa mengubah ini sewaktu-waktu; pesan error menyarankan Tempel Teks sebagai jalan lain.
 */

/** Error dengan pesan yang aman ditampilkan ke pengguna. */
export class TranscriptError extends Error {}

export type Transcript = { title: string; channel: string; seconds: number; lang: string; auto: boolean; text: string };

type Track = { baseUrl: string; languageCode: string; kind?: string };
type Player = {
  playabilityStatus?: { status?: string; reason?: string };
  videoDetails?: { title?: string; author?: string; lengthSeconds?: string };
  captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: Track[] } };
};
type Cue = { start: number; text: string };

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  "Accept-Language": "id,en;q=0.8",
  // Lewati halaman persetujuan cookie (bila server berada di Eropa)
  Cookie: "SOCS=CAI; CONSENT=YES+cb",
};
const BLOCKED = "YouTube sedang menolak permintaan dari server. Coba lagi beberapa menit lagi, atau salin transkrip dari YouTube lalu pakai Tempel Teks.";
const NO_CAPTIONS = "Video ini tidak punya subtitle/transkrip. Pilih video yang punya subtitle (CC), atau tempel teksnya lewat Tempel Teks.";

async function get(url: string, init: RequestInit = {}) {
  const res = await fetch(url, { ...init, headers: { ...HEADERS, ...init.headers }, signal: AbortSignal.timeout(20_000) });
  if (res.status === 429) throw new TranscriptError(BLOCKED);
  if (!res.ok) throw new Error(`Permintaan transkrip YouTube gagal (${res.status})`);
  return res;
}

export async function youtubeTranscript(id: string): Promise<Transcript> {
  const html = await (await get(`https://www.youtube.com/watch?v=${id}&hl=id`)).text();
  if (html.includes('class="g-recaptcha"')) throw new TranscriptError(BLOCKED);
  const key = html.match(/"INNERTUBE_API_KEY":\s*"([\w-]+)"/)?.[1];
  const player = (await (
    await get(`https://www.youtube.com/youtubei/v1/player${key ? `?key=${key}` : ""}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context: { client: { clientName: "ANDROID", clientVersion: "20.10.38" } }, videoId: id }),
    })
  ).json()) as Player;

  const status = player.playabilityStatus?.status;
  if (status && status !== "OK") {
    if (/bot/i.test(player.playabilityStatus?.reason ?? "")) throw new TranscriptError(BLOCKED);
    throw new TranscriptError(
      status === "LOGIN_REQUIRED"
        ? "Video ini privat atau dibatasi usia, jadi transkripnya tidak bisa diambil."
        : "Video tidak ditemukan atau tidak bisa diputar. Periksa lagi tautannya.",
    );
  }

  const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  const lang = (t: Track) => t.languageCode.split("-")[0];
  const manual = tracks.filter((t) => t.kind !== "asr");
  // Subtitle buatan manusia (id/en) paling akurat; lalu subtitle otomatis (bahasa asli video); lalu subtitle lain.
  const track = manual.find((t) => lang(t) === "id") ?? manual.find((t) => lang(t) === "en") ?? tracks.find((t) => t.kind === "asr") ?? tracks[0];
  if (!track) throw new TranscriptError(NO_CAPTIONS);

  const xml = await (await get(track.baseUrl.replace(/&fmt=[^&]*/, ""))).text();
  const text = toParagraphs(parseCues(xml));
  // XML kosong = YouTube meminta token tambahan (permintaan dianggap bot)
  if (!text) throw new TranscriptError(xml.trim() ? NO_CAPTIONS : BLOCKED);

  const d = player.videoDetails ?? {};
  return {
    title: d.title?.trim() || "Video YouTube",
    channel: d.author?.trim() ?? "",
    seconds: Number(d.lengthSeconds) || 0,
    lang: track.languageCode,
    auto: track.kind === "asr",
    text,
  };
}

/** XML subtitle: format lama `<text start="detik">` atau srv3 `<p t="milidetik">`. */
function parseCues(xml: string): Cue[] {
  return [...xml.matchAll(/<(text|p)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, attrs, body]) => ({
    start: tag === "p" ? Number(attrs.match(/\bt="(\d+)"/)?.[1] ?? 0) / 1000 : Number(attrs.match(/\bstart="([\d.]+)"/)?.[1] ?? 0),
    text: clean(body),
  }));
}

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(s: string) {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== "#") return ENTITY[e.toLowerCase()] ?? m;
    const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
  });
}

function clean(body: string) {
  const strip = (s: string) => s.replace(/<[^>]*>/g, "");
  // Isi subtitle kadang di-escape dua kali (&amp;#39;) dan berisi tag <font>/<s>
  return strip(decode(decode(strip(body))))
    .replace(/\[[^\]]{1,40}\]|[♪♫]/g, " ") // [Musik], [Tepuk tangan], ♪
    .replace(/\s+/g, " ")
    .trim();
}

/** Potongan subtitle digabung jadi paragraf ±1 menit supaya enak dibaca & diolah AI. */
function toParagraphs(cues: Cue[]) {
  const paras: string[] = [];
  let cur: string[] = [];
  let from = 0;
  for (const c of cues) {
    if (!c.text) continue;
    if (!cur.length) from = c.start;
    cur.push(c.text);
    const span = c.start - from;
    if (span >= 90 || (span >= 45 && /[.?!]["')]?$/.test(c.text))) {
      paras.push(cur.join(" "));
      cur = [];
    }
  }
  if (cur.length) paras.push(cur.join(" "));
  return paras.join("\n\n");
}
