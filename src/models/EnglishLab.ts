import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const Correction = { original: String, corrected: String, explanation: String, type: { type: String }, _id: false };

/** Cek Tulisan: tulisan (Indonesia/Inggris) beserta feedback AI. */
const EssaySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    taskType: String,
    language: { type: String, default: "en" },
    prompt: String,
    text: String,
    wordCount: Number,
    feedback: {
      overall: String,
      score: Number, // 0–100
      band: Number, // perkiraan IELTS 0–9 (hanya tulisan Inggris)
      // content/structure/language/mechanics = skala 0–100; task/coherence/lexical/grammar = data lama (0–9)
      scores: {
        content: Number, structure: Number, language: Number, mechanics: Number,
        task: Number, coherence: Number, lexical: Number, grammar: Number,
      },
      strengths: [String],
      improvements: [String],
      corrections: [Correction],
      revised: String,
    },
  },
  { timestamps: true },
);

/** Speaking Practice: rekaman → transkrip → feedback. */
const SpeakingSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    mode: String,
    question: String,
    transcript: String,
    duration: Number, // detik
    feedback: {
      overall: String,
      band: Number,
      scores: { fluency: Number, grammar: Number, vocabulary: Number, coherence: Number },
      wpm: Number,
      fillers: [String],
      strengths: [String],
      corrections: [Correction],
      betterAnswer: String,
      tips: [String],
    },
  },
  { timestamps: true },
);

/** Modul Ajar (lesson plan) untuk PPL / microteaching. */
const LessonPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: String,
    grade: String,
    topic: String,
    subject: String, // mata pelajaran
    skill: String, // (data lama)
    approach: String,
    duration: String,
    content: String, // Markdown
  },
  { timestamps: true },
);

export const Essay: Model<InferSchemaType<typeof EssaySchema>> = models.Essay || model("Essay", EssaySchema);
export const Speaking: Model<InferSchemaType<typeof SpeakingSchema>> = models.Speaking || model("Speaking", SpeakingSchema);
export const LessonPlan: Model<InferSchemaType<typeof LessonPlanSchema>> =
  models.LessonPlan || model("LessonPlan", LessonPlanSchema);
