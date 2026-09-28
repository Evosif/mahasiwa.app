/**
 * Jembatan antar-komponen di halaman bab (editor catatan ↔ panel Chat AI), lewat event window:
 * - "Tanya AI" dari teks yang diseleksi di catatan → panel Chat AI terbuka dan pertanyaan terkirim.
 * - "Tambahkan ke catatan" dari jawaban AI → disisipkan ke akhir catatan bab (lalu tersimpan otomatis).
 * - "Tanya AI" dari menu "/" atau toolbar HP → panel Chat AI terbuka tanpa pertanyaan.
 */
export const ASK_AI = "mhs:ask-ai";
export const INSERT_NOTE = "mhs:insert-note";
export const OPEN_CHAT = "mhs:open-chat";

export function openChat() {
  window.dispatchEvent(new Event(OPEN_CHAT));
}

export function askAI(question: string) {
  window.dispatchEvent(new CustomEvent<string>(ASK_AI, { detail: question }));
}

export function insertIntoNote(markdown: string) {
  window.dispatchEvent(new CustomEvent<string>(INSERT_NOTE, { detail: markdown }));
}

/** "Tanya AI" untuk teks yang diseleksi di catatan. */
export function askAboutSelection(text: string) {
  askAI(`Jelaskan bagian catatanku ini dengan sederhana, beserta contoh nyatanya:\n\n> ${text.slice(0, 1500).replace(/\n+/g, "\n> ")}`);
}
