import "server-only";
import OpenAI from "openai";
import type { z } from "zod";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Dua "tier" AI:
 * - fast → Groq (±1–3 detik): kuis, flashcard, tutor, tugas, writing/speaking, alat cepat, modul ajar
 * - deep → Nous/DeepSeek: ringkasan materi, prediksi soal, presentasi
 * Bila satu penyedia gagal (rate limit/down), otomatis dicoba di penyedia lainnya.
 */
export type Tier = "fast" | "deep";

type Provider = { name: string; client: OpenAI; model: string; extra: Record<string, unknown> };

const groq: Provider | null = process.env.GROQ_API_KEY
  ? {
      name: "groq",
      client: new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: "https://api.groq.com/openai/v1" }),
      model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
      extra: { reasoning_effort: "low" },
    }
  : null;

const nous: Provider | null = process.env.NOUS_API_KEY
  ? {
      name: "nous",
      client: new OpenAI({
        apiKey: process.env.NOUS_API_KEY,
        baseURL: process.env.AI_BASE_URL ?? "https://inference-api.nousresearch.com/v1",
      }),
      model: process.env.AI_MODEL ?? "deepseek/deepseek-v4.1-flash",
      // Matikan "thinking" bawaan DeepSeek agar cepat & token tidak habis untuk penalaran.
      extra: process.env.AI_REASONING === "on" ? {} : { reasoning: { enabled: false } },
    }
  : null;

function providers(tier: Tier): Provider[] {
  const order = tier === "fast" ? [groq, nous] : [nous, groq];
  const list = order.filter((p): p is Provider => p !== null);
  if (!list.length) throw new Error("Belum ada API key AI (GROQ_API_KEY / NOUS_API_KEY)");
  return list;
}

/** Jalankan `fn` di penyedia utama; bila error, coba penyedia cadangan. */
async function withFallback<T>(tier: Tier, fn: (p: Provider) => Promise<T>): Promise<T> {
  let lastErr: unknown;
  for (const p of providers(tier)) {
    try {
      return await fn(p);
    } catch (err) {
      lastErr = err;
      console.error(`[ai] ${p.name} gagal:`, err instanceof Error ? err.message : err);
    }
  }
  throw lastErr;
}

type Opts = { temperature?: number; maxTokens?: number; tier?: Tier };

export async function chat(messages: ChatMessage[], opts: Opts = {}) {
  return withFallback(opts.tier ?? "fast", async (p) => {
    const res = await p.client.chat.completions.create({
      model: p.model,
      messages,
      ...p.extra,
      temperature: opts.temperature ?? 0.4,
      max_tokens: opts.maxTokens ?? 6000,
    });
    const text = res.choices[0]?.message?.content?.trim() ?? "";
    if (!text) throw new Error("Jawaban AI kosong");
    return text;
  });
}

function extractJSON(raw: string) {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : raw;
  const start = body.search(/[[{]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  return JSON.parse(start >= 0 && end > start ? body.slice(start, end + 1) : body);
}

/** Minta output JSON lalu validasi dengan zod; ulangi bila formatnya salah. */
export async function chatJSON<T>(schema: z.ZodType<T>, messages: ChatMessage[], opts: Opts & { retries?: number } = {}): Promise<T> {
  return withFallback(opts.tier ?? "fast", async (p) => {
    let lastError: unknown;
    let convo = [...messages];
    for (let attempt = 0; attempt <= (opts.retries ?? 2); attempt++) {
      const res = await p.client.chat.completions.create({
        model: p.model,
        messages: convo,
        ...p.extra,
        temperature: opts.temperature ?? 0.3,
        max_tokens: opts.maxTokens ?? 12000,
        response_format: { type: "json_object" },
      });
      const raw = res.choices[0]?.message?.content ?? "";
      try {
        return schema.parse(extractJSON(raw));
      } catch (err) {
        lastError = err;
        convo = [
          ...messages,
          { role: "assistant", content: raw },
          { role: "user", content: `Output sebelumnya tidak valid (${String(err).slice(0, 500)}). Kirim ulang HANYA JSON valid sesuai format.` },
        ];
      }
    }
    throw new Error(`AI gagal menghasilkan JSON valid: ${String(lastError)}`);
  });
}

/** Streaming teks; `onDone` dipanggil dengan teks lengkap setelah selesai. */
export async function chatStream(messages: ChatMessage[], onDone?: (full: string) => Promise<void> | void, opts: Opts = {}) {
  // Fallback hanya saat membuka stream (sebelum ada teks terkirim).
  const stream = await withFallback(opts.tier ?? "fast", (p) =>
    p.client.chat.completions.create({
      model: p.model,
      messages,
      ...p.extra,
      temperature: opts.temperature ?? 0.5,
      max_tokens: opts.maxTokens ?? 6000,
      stream: true,
    }),
  );
  const encoder = new TextEncoder();
  let full = "";
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const part of stream) {
          const delta = part.choices[0]?.delta?.content ?? "";
          if (delta) {
            full += delta;
            controller.enqueue(encoder.encode(delta));
          }
        }
        await onDone?.(full);
      } catch (err) {
        controller.enqueue(encoder.encode(`\n\n[Terjadi kesalahan AI: ${String(err)}]`));
      } finally {
        controller.close();
      }
    },
  });
}

/** Speech-to-text bahasa Inggris dengan Whisper di Groq. */
export async function transcribe(file: File) {
  if (!groq) throw new Error("Fitur speaking butuh GROQ_API_KEY");
  const res = (await groq.client.audio.transcriptions.create({
    file,
    model: process.env.GROQ_STT_MODEL ?? "whisper-large-v3-turbo",
    language: "en",
    response_format: "verbose_json",
  })) as unknown as { text: string; duration?: number };
  return { text: res.text.trim(), duration: res.duration ?? 0 };
}
