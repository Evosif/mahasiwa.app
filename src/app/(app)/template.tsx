/** Dipasang ulang tiap pindah menu (Dashboard → Ujian → …), jadi halaman baru memudar masuk (.page-enter di globals.css). */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
