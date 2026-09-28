export const MAX_UPLOAD_MB = 100;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
/** Rekaman kuliah (audio) per file: batas transkripsi Groq Whisper. Rekaman panjang dipecah jadi beberapa file. */
export const MAX_AUDIO_MB = 25;
export const MAX_AUDIO_BYTES = MAX_AUDIO_MB * 1024 * 1024;
export const AUDIO_EXT = [".mp3", ".m4a", ".wav", ".ogg", ".webm", ".flac"] as const;
/** Jumlah file maksimal untuk satu materi (digabung jadi satu catatan). */
export const MAX_UPLOAD_FILES = 5;
