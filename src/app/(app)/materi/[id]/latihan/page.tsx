import { redirect } from "next/navigation";

/** Hub "Latihan" sudah dihapus (tiap latihan kini punya menu sendiri); alamat lama diarahkan ke halaman materi. */
export default async function OldPracticeHub({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/materi/${id}`);
}
