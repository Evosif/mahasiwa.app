import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const QuizSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true, index: true },
    title: String,
    difficulty: { type: String, enum: ["mudah", "sedang", "sulit"], default: "sedang" },
    questions: [
      { question: String, options: [String], answerIndex: Number, explanation: String, _id: false },
    ],
  },
  { timestamps: true },
);

const QuizAttemptSchema = new Schema(
  {
    quizId: { type: Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    answers: [Number],
    score: Number,
    total: Number,
  },
  { timestamps: true },
);

export const Quiz: Model<InferSchemaType<typeof QuizSchema>> = models.Quiz || model("Quiz", QuizSchema);
export const QuizAttempt: Model<InferSchemaType<typeof QuizAttemptSchema>> =
  models.QuizAttempt || model("QuizAttempt", QuizAttemptSchema);
