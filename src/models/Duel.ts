import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Pemain duel. `pos` = nomor soal berikutnya; soal yang sedang tampil dicatat di `qFor` + `qAt` (waktu server)
 * sehingga waktu jawab dihitung server dan tidak ulang dari awal saat halaman dimuat ulang.
 */
const PlayerSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    campusCode: { type: String, default: "" }, // kampus saat bergabung (untuk peringkat kampus)
    pos: { type: Number, default: 0 },
    qFor: { type: Number, default: -1 },
    qAt: Date,
    answers: [Number], // nomor opsi; -1 = habis waktu
    points: [Number],
    score: { type: Number, default: 0 },
    xp: { type: Number, default: 0 }, // XP yang didapat dari duel ini
    finishedAt: Date,
  },
  { _id: false },
);

/**
 * Duel 1vs1: dua mahasiswa menjawab soal yang sama (dibuat AI dari materi penantang) dengan batas waktu per soal.
 * `players[0]` = penantang, `players[1]` = lawan (ditambahkan saat bergabung). `opponentId` terisi sejak awal bila
 * menantang orang tertentu. `open` = tampil di "Tantangan terbuka" untuk siapa pun.
 */
const DuelSchema = new Schema(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    opponentId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    open: { type: Boolean, default: false },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true },
    title: String, // judul materi
    chapters: [Number], // bab sumber soal (mulai 0); kosong = semua bab
    chapterLabel: String,
    count: Number, // jumlah soal
    questions: [
      {
        question: String,
        options: [String],
        answerIndex: Number,
        explanation: String,
        chapter: Number,
        _id: false,
      },
    ],
    players: [PlayerSchema],
    status: { type: String, enum: ["active", "done", "expired", "cancelled"], default: "active", index: true },
    winnerId: { type: Schema.Types.ObjectId, default: null }, // null + done = seri
    winnerCampus: { type: String, default: "" },
    finishedAt: Date,
  },
  { timestamps: true },
);
DuelSchema.index({ "players.userId": 1, status: 1 });
DuelSchema.index({ status: 1, finishedAt: -1 });

export const Duel: Model<InferSchemaType<typeof DuelSchema>> = models.Duel || model("Duel", DuelSchema);
export type DuelDoc = InferSchemaType<typeof DuelSchema> & { _id: unknown };
