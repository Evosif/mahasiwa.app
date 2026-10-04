import "server-only";
import { unlink } from "node:fs/promises";
import mongoose, { Types } from "mongoose";
import { Activity } from "@/models/Activity";
import { ChatThread } from "@/models/ChatThread";
import { Chunk } from "@/models/Chunk";
import { Course } from "@/models/Course";
import { Event } from "@/models/Event";
import { ExamPrediction } from "@/models/ExamPrediction";
import { Flashcard } from "@/models/Flashcard";
import { GuestOnboarding } from "@/models/GuestOnboarding";
import { Material } from "@/models/Material";
import { MindMap } from "@/models/MindMap";
import { Quiz, QuizAttempt } from "@/models/Quiz";
import { Report } from "@/models/Report";
import { TermInsight } from "@/models/TermInsight";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";

/**
 * Hapus akun beserta SEMUA datanya (hak pengguna, UU PDP): materi + file unggahan di disk, potongan teks, flashcard,
 * kuis & jawabannya, chat, mind map, istilah, mata kuliah, prediksi soal, aktivitas/XP, catatan pemakaian, laporan,
 * catatan kenalan saat masih tamu, dan sisa data Duel & Simulasi Ujian lama. Log tindakan admin (AdminLog) tetap disimpan sebagai jejak audit.
 */
export async function deleteAccount(userId: string) {
  const uid = new Types.ObjectId(userId);
  const materials = await Material.collection.find({ userId: uid }, { projection: { filePath: 1, files: 1 } }).toArray();
  const materialIds = materials.map((m) => m._id);
  const paths = new Set(
    materials.flatMap((m) => [m.filePath, ...((m.files ?? []) as { path?: string }[]).map((f) => f.path)]).filter((p): p is string => typeof p === "string" && !!p),
  );
  const db = mongoose.connection.db;
  await Promise.all([
    Chunk.deleteMany({ materialId: { $in: materialIds } }),
    Flashcard.deleteMany({ userId: uid }),
    QuizAttempt.deleteMany({ userId: uid }),
    Quiz.deleteMany({ userId: uid }),
    ChatThread.deleteMany({ userId: uid }),
    MindMap.deleteMany({ userId: uid }),
    TermInsight.deleteMany({ userId: uid }),
    Course.deleteMany({ userId: uid }),
    ExamPrediction.deleteMany({ userId: uid }),
    Activity.deleteMany({ userId: uid }),
    Event.deleteMany({ userId: uid }),
    Visit.deleteMany({ userId: uid }),
    Report.deleteMany({ userId: uid }),
    GuestOnboarding.deleteMany({ userId: uid }), // catatan kenalan saat masih tamu
    // Duel/Tantangan sudah dihapus dari aplikasi; bersihkan data lama milik akun ini
    db?.collection("duels").deleteMany({ creatorId: uid }),
    db?.collection("duels").updateMany({ "players.userId": uid }, { $pull: { players: { userId: uid } } } as never),
    db?.collection("duelratings").deleteMany({ userId: uid }),
    // Simulasi Ujian juga sudah dihapus (2026-09-29)
    db?.collection("simulations").deleteMany({ userId: uid }),
  ]);
  await Material.deleteMany({ userId: uid });
  await Promise.all([...paths].map((p) => unlink(p).catch(() => {})));
  await User.deleteOne({ _id: uid });
}
