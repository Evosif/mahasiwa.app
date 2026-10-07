import { describe, expect, it } from "vitest";
import { durationLabel, youtubeEmbed, youtubeId, youtubeThumb, youtubeUrl } from "./youtube";

const ID = "dQw4w9WgXcQ"; // 11 karakter

describe("youtubeId", () => {
  it("berbagai bentuk tautan resmi", () => {
    expect(youtubeId(`https://www.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(youtubeId(`https://youtu.be/${ID}`)).toBe(ID);
    expect(youtubeId(`https://www.youtube.com/shorts/${ID}`)).toBe(ID);
    expect(youtubeId(`https://www.youtube.com/live/${ID}`)).toBe(ID);
    expect(youtubeId(`https://www.youtube.com/embed/${ID}?start=30`)).toBe(ID);
    expect(youtubeId(`https://m.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(youtubeId(`https://music.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(youtubeId(`https://www.youtube-nocookie.com/embed/${ID}`)).toBe(ID);
  });

  it("ID saja dan tautan tanpa skema", () => {
    expect(youtubeId(ID)).toBe(ID);
    expect(youtubeId(`youtu.be/${ID}`)).toBe(ID);
  });

  it("tautan lain / ID salah → null", () => {
    expect(youtubeId("halo semuanya")).toBeNull();
    expect(youtubeId("https://vimeo.com/12345")).toBeNull();
    expect(youtubeId("https://youtube.com/watch?v=pendek")).toBeNull();
    expect(youtubeId("")).toBeNull();
  });
});

describe("label & tautan", () => {
  it("durasi video", () => {
    expect(durationLabel(2700)).toBe("45 mnt");
    expect(durationLabel(2730)).toBe("46 mnt"); // 45,5 menit dibulatkan
    expect(durationLabel(4500)).toBe("1 j 15 mnt");
    expect(durationLabel(60)).toBe("1 mnt");
    expect(durationLabel(null)).toBe("");
  });

  it("tautan & gambar dari ID", () => {
    expect(youtubeUrl(ID)).toBe(`https://www.youtube.com/watch?v=${ID}`);
    expect(youtubeEmbed(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}`);
    expect(youtubeThumb(ID)).toContain(`vi/${ID}/`);
  });
});
