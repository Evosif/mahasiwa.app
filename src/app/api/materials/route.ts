import { NextResponse, after } from "next/server";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { ALLOWED_EXT, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, extractText } from "@/lib/extract";
import { processMaterial } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { Material } from "@/models/Material";

export const maxDuration = 300;

export const POST = withAuth(async (req, session) => {
  const form = await req.formData();
  const file = form.get("file");
  const pasted = String(form.get("text") ?? "").trim();
  let title = String(form.get("title") ?? "").trim();
  const subject = String(form.get("subject") ?? "").trim();

  const id = new Types.ObjectId();
  let text = "";
  let fileInfo: Record<string, unknown> = {};

  if (file instanceof File && file.size > 0) {
    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXT.includes(ext as (typeof ALLOWED_EXT)[number]))
      return jsonError("Format belum didukung. Gunakan PDF, DOCX, PPTX, TXT, MD, atau gambar (JPG/PNG).");
    if (file.size > MAX_UPLOAD_BYTES) return jsonError(`Ukuran file maksimal ${MAX_UPLOAD_MB} MB`);
    const buffer = Buffer.from(await file.arrayBuffer());
    try {
      text = await extractText(buffer, file.name);
    } catch (err) {
      console.error(err);
      return jsonError("Gagal membaca isi file. Pastikan file tidak rusak atau terkunci kata sandi.");
    }
    const dir = path.join(process.cwd(), "storage", "uploads", session.userId);
    await mkdir(dir, { recursive: true });
    const filePath = path.join(dir, `${id}${ext}`);
    await writeFile(filePath, buffer);
    fileInfo = { fileName: file.name, filePath, mimeType: file.type, size: file.size };
    if (!title) title = file.name.replace(/\.[^.]+$/, "");
  } else if (pasted) {
    text = pasted;
    if (!title) title = pasted.slice(0, 50).split("\n")[0];
  } else {
    return jsonError("Pilih file atau tempel teks materi");
  }

  // Batas aman dokumen MongoDB (16 MB); ±5 juta karakter ≈ 2.000+ halaman.
  if (text.length > 5_000_000) text = text.slice(0, 5_000_000);

  if (text.length < 100)
    return jsonError("Teks yang terbaca terlalu sedikit. Pastikan file/foto jelas dan berisi materi, atau tempel teksnya.");

  await Material.create({
    _id: id,
    userId: session.userId,
    title: title.slice(0, 150),
    subject,
    text,
    status: "processing",
    ...fileInfo,
  });
  await awardXp(session.userId, XP.upload);
  after(() => processMaterial(String(id)));
  return NextResponse.json({ id: String(id) });
});
