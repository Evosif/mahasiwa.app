/** ID video (11 karakter) dari tautan YouTube: watch?v=, youtu.be/, shorts/, live/, embed/ (juga m./music.), atau ID saja. */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  const id =
    host === "youtu.be"
      ? url.pathname.slice(1).split("/")[0]
      : host === "youtube.com" || host === "youtube-nocookie.com"
        ? (url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/)?.[1])
        : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;

/** 2730 → "45 mnt", 4500 → "1 j 15 mnt". */
export function durationLabel(seconds?: number | null) {
  if (!seconds) return "";
  const min = Math.max(1, Math.round(seconds / 60));
  return min >= 60 ? `${Math.floor(min / 60)} j${min % 60 ? ` ${min % 60} mnt` : ""}` : `${min} mnt`;
}
