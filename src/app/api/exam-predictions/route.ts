import { NextResponse, after } from "next/server";
import path from "node:path";
import { Types, isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { ALLOWED_EXT, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, extractText } from "@/lib/extract";
import { processExamPrediction } from "@/lib/study";
import { SAME_NAME, cleanCourseName, ensureCourse } from "@/lib/courses";
import { ExamPrediction } from "@/models/ExamPrediction";
import { Material } from "@/models/Material";

export const maxDuration = 300;

const MAX_FILES = 10;
const COUNTS = [5, 10, 15];
const EXAM_TYPES: Record<string, string> = { latihan: "latihan", kuis: "kuis", uts: "UTS", uas: "UAS" };

/** Buat koleksi prediksi dari soal ujian lama (beberapa file dan/atau teks tempelan). */
export const POST = withAuth(async (req, session) => {
  // Tolak lebih awal sebelum seluruh body multipart ditampung di memori.
  const declaredSize = Number(req.headers.get("content-length") ?? 0);
  if (declaredSize > MAX_FILES * MAX_UPLOAD_BYTES + 10 * 1024 * 1024) return jsonError("Total ukuran file terlalu besar.", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return jsonError("Data unggahan tidak valid");
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const pasted = String(form.get("text") ?? "").trim();
  let subject = cleanCourseName(form.get("subject"));
  const examType = EXAM_TYPES[String(form.get("examType") ?? "")];
  const notes = [examType && examType !== "latihan" ? `Soal ini untuk persiapan ${examType}.` : "", String(form.get("notes") ?? "").trim().slice(0, 2000)]
    .filter(Boolean)
    .join("\n");
  const count = COUNTS.includes(Number(form.get("count"))) ? Number(form.get("count")) : 10;
  const materialId = String(form.get("materialId") ?? "");
  let title = String(form.get("title") ?? "").trim();

  if (!files.length && !pasted) return jsonError("Unggah file soal atau tempel teks soalnya");
  if (files.length > MAX_FILES) return jsonError(`Maksimal ${MAX_FILES} file sekaligus`);

  const parts: string[] = [];
  for (const file of files) {
    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXT.includes(ext as (typeof ALLOWED_EXT)[number]))
      return jsonError(`Format ${file.name} belum didukung. Gunakan PDF, DOCX, PPTX, TXT, atau foto (JPG/PNG).`);
    if (file.size > MAX_UPLOAD_BYTES) return jsonError(`Ukuran file maksimal ${MAX_UPLOAD_MB} MB`);
    try {
      parts.push(`### ${file.name}\n${await extractText(Buffer.from(await file.arrayBuffer()), file.name)}`);
    } catch (err) {
      console.error(err);
      return jsonError(`Gagal membaca ${file.name}. Pastikan file jelas, tidak rusak, dan tidak terkunci kata sandi.`);
    }
  }
  if (pasted) parts.push(pasted);
  const text = parts.join("\n\n").slice(0, 200_000);
  if (text.replace(/\s+/g, "").length < 50)
    return jsonError("Teks soal yang terbaca terlalu sedikit. Pastikan file/foto jelas atau tempel teks soalnya.");

  if (!title) title = subject ? `Prediksi ${subject}` : files[0] ? files[0].name.replace(/\.[^.]+$/, "") : "Prediksi Soal Ujian";

  subject = await ensureCourse(session.userId, subject);
  // Materi pendukung: yang dipilih, atau otomatis materi terbaru di mata kuliah yang sama.
  const material = isValidObjectId(materialId)
    ? await Material.findOne({ _id: materialId, userId: session.userId, status: "ready" }).select("_id").lean()
    : subject
      ? await Material.findOne({ userId: session.userId, subject, status: "ready" }).collation(SAME_NAME).sort({ createdAt: -1 }).select("_id").lean()
      : null;
  const id = new Types.ObjectId();
  await ExamPrediction.create({
    _id: id,
    userId: session.userId,
    title: title.slice(0, 150),
    subject,
    notes,
    count,
    text,
    materialId: material?._id,
    sources: files.map((f) => ({ name: f.name, size: f.size })),
    status: "processing",
  });
  // XP diberikan di processExamPrediction setelah AI berhasil (lihat awardXpOnce).
  after(() => processExamPrediction(String(id)));
  return NextResponse.json({ id: String(id) });
});
