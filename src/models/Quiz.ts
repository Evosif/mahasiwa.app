import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const QuizSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true, index: true },
    title: String,
    difficulty: { type: String, enum: ["mudah", "sedang", "sulit"], default: "sedang" },
    type: { type: String, default: "pg" }, // pg | bs | isian (lihat src/lib/quiz.ts)
    chapters: [Number], // bab sumber soal (mulai 0); kosong = semua bab
    questions: [
      {
        question: String,
        options: [String], // pg: 4 opsi, bs: ["Benar","Salah"], isian: kosong
        answerIndex: Number,
        answer: String, // isian: kunci jawaban
        accepted: [String], // isian: variasi jawaban yang juga benar
        chapter: Number, // bab asal soal (mulai 0), untuk "Baca bab ini"
        explanation: String,
        _id: false,
      },
    ],
  },
  { timestamps: true },
);

const QuizAttemptSchema = new Schema(
  {
    quizId: { type: Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    answers: [Schema.Types.Mixed], // nomor opsi (pg/bs) atau teks (isian)
    score: Number,
    total: Number,
  },
  { timestamps: true },
);

export const Quiz: Model<InferSchemaType<typeof QuizSchema>> = models.Quiz || model("Quiz", QuizSchema);
export const QuizAttempt: Model<InferSchemaType<typeof QuizAttemptSchema>> =
  models.QuizAttempt || model("QuizAttempt", QuizAttemptSchema);
