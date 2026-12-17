import { NextResponse, after } from "next/server";
import path from "node:path";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { ALLOWED_EXT, MAX_AUDIO_BYTES, MAX_AUDIO_MB, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, extractText, isAudio } from "@/lib/extract";
import { MAX_UPLOAD_FILES } from "@/lib/limits";
import { processMaterial } from "@/lib/study";
import { cleanCourseName, ensureCourse } from "@/lib/courses";
import { parseNoteSettings } from "@/lib/note-settings";
import { youtubeId } from "@/lib/youtube";
import { TranscriptError, youtubeTranscript, type Transcript } from "@/lib/youtube-transcript";
import { Material } from "@/models/Material";

export const maxDuration = 300;

type SavedFile = { name: string; path: string; mimeType: string; size: number };

/**
 * Buat materi dari beberapa file (digabung jadi satu), tautan video YouTube (transkrip subtitle), atau teks tempelan,
 * lalu AI menulis catatannya di latar belakang.
 */
export const POST = withAuth(async (req, session) => {
  // Tolak lebih awal sebelum seluruh body multipart ditampung di memori.
  const declaredSize = Number(req.headers.get("content-length") ?? 0);
  if (declaredSize > MAX_UPLOAD_FILES * MAX_UPLOAD_BYTES + 10 * 1024 * 1024) return jsonError("Total ukuran file terlalu besar.", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return jsonError("Data unggahan tidak valid");
  const files = [...form.getAll("files"), form.get("file")].filter((f): f is File => f instanceof File && f.size > 0);
  const pasted = String(form.get("text") ?? "").trim();
  const link = String(form.get("youtube") ?? "").trim();
  const videoId = link ? youtubeId(link) : null;
  if (link && !videoId) return jsonError("Tautan YouTube tidak dikenali. Contoh: https://www.youtube.com/watch?v=…");
  if (!cleanCourseName(form.get("subject"))) return jsonError("Pilih mata kuliah terlebih dahulu");
  if (files.length > MAX_UPLOAD_FILES) return jsonError(`Maksimal ${MAX_UPLOAD_FILES} file untuk satu materi`);
  for (const file of files) {
    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXT.includes(ext as (typeof ALLOWED_EXT)[number]))
      return jsonError(`Format "${file.name}" belum didukung. Gunakan PDF, DOCX, PPTX, TXT, MD, gambar (JPG/PNG), atau rekaman (MP3/M4A/WAV).`);
    if (file.size > MAX_UPLOAD_BYTES) return jsonError(`"${file.name}" melebihi ${MAX_UPLOAD_MB} MB`);
    if (isAudio(ext) && file.size > MAX_AUDIO_BYTES)
      return jsonError(`Rekaman "${file.name}" melebihi ${MAX_AUDIO_MB} MB. Potong jadi beberapa bagian (maks. ${MAX_UPLOAD_FILES} file) atau simpan dengan kualitas lebih rendah (mono 64 kbps).`);
  }
  if (!files.length && !pasted && !videoId) return jsonError("Pilih file, tautan YouTube, atau tempel teks materi");

  const id = new Types.ObjectId();
  const saved: SavedFile[] = [];
  const removeSaved = () => Promise.all(saved.map((f) => unlink(f.path).catch(() => {})));
  let text = pasted;
  let video: Transcript | null = null;

  if (videoId) {
    try {
      video = await youtubeTranscript(videoId);
    } catch (err) {
      console.error("youtube", videoId, err);
      return jsonError(err instanceof TranscriptError ? err.message : "Gagal mengambil transkrip video. Periksa tautannya lalu coba lagi.");
    }
    text = video.text;
  } else if (files.length) {
    const dir = path.join(process.cwd(), "storage", "uploads", session.userId);
    await mkdir(dir, { recursive: true });
    const parts: string[] = [];
    // Satu per satu supaya memori tidak menampung semua file sekaligus.
    for (const [i, file] of files.entries()) {
      const ext = path.extname(file.name).toLowerCase();
      const buffer = Buffer.from(await file.arrayBuffer());
      let content: string;
      try {
        content = await extractText(buffer, file.name);
      } catch (err) {
        console.error(err);
        await removeSaved();
        return jsonError(
          isAudio(ext)
            ? `Gagal mengubah rekaman "${file.name}" jadi teks. Pastikan suaranya jelas lalu coba lagi.`
            : `Gagal membaca "${file.name}". Pastikan file tidak rusak atau terkunci kata sandi.`,
        );
      }
      const filePath = path.join(dir, `${id}${files.length > 1 ? `-${i + 1}` : ""}${ext}`);
      await writeFile(filePath, buffer);
      saved.push({ name: file.name, path: filePath, mimeType: file.type, size: file.size });
      parts.push(files.length > 1 ? `=== ${file.name} ===\n${content}` : content);
    }
    text = parts.join("\n\n");
  }

  // Batas aman dokumen MongoDB (16 MB); ±5 juta karakter ≈ 2.000+ halaman.
  if (text.length > 5_000_000) text = text.slice(0, 5_000_000);
  if (text.length < 100) {
    await removeSaved();
    return jsonError(
      video
        ? "Transkrip video terlalu pendek untuk dijadikan catatan. Pilih video penjelasan yang lebih panjang."
        : "Teks yang terbaca terlalu sedikit. Pastikan file/foto jelas dan berisi materi, atau tempel teksnya.",
    );
  }

  // Judul sementara; AI menggantinya dengan judul sesuai isi setelah catatan selesai.
  const title = video ? video.title : saved.length ? saved[0].name.replace(/\.[^.]+$/, "") : pasted.slice(0, 50).split("\n")[0];
  const noteSettings = parseNoteSettings({ mode: form.get("mode"), tone: form.get("tone"), language: form.get("language") });
  const first = saved[0];
  await Material.create({
    _id: id,
    userId: session.userId,
    title: title.slice(0, 150),
    subject: await ensureCourse(session.userId, form.get("subject")),
    text,
    status: "processing",
    ...(first ? { fileName: first.name, filePath: first.path, mimeType: first.mimeType, size: first.size } : {}),
  });
  // Lewat driver agar tetap tersimpan walau schema Mongoose di server dev masih versi lama.
  const youtube = video && { videoId, title: video.title, channel: video.channel, seconds: video.seconds, lang: video.lang, auto: video.auto };
  await Material.collection.updateOne({ _id: id }, { $set: { files: saved, noteSettings, ...(youtube ? { youtube } : {}) } });
  // XP diberikan di processMaterial setelah AI berhasil (lihat awardXpOnce).
  after(() => processMaterial(String(id), { autoTitle: true }));
  track(session.userId, "unggah");
  return NextResponse.json({ id: String(id) });
});
