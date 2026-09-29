# Rencana Belajar Hari Ini (cadangan, 2026-09-29)

Baris "Langkah berikutnya" di Dashboard (di bawah statistik): tugas harian tanpa AI dari `todayPlan`
(ulang kartu jatuh tempo → baca bab berikutnya → jelaskan bab terakhir; ujian dekat didahulukan),
▾ langkah lain, ✕ sembunyikan hari ini (localStorage `mhs_plan_hidden`).

Kenapa dihapus: pemilik menilai "tidak berguna".

Cara mengembalikan: salin kedua file ke jalur aslinya tanpa `.txt`, lalu di `src/app/(app)/dashboard/page.tsx`
impor `TodayPlan` & `todayPlan`, tambahkan `todayPlan(user._id, user.preferences?.dailyMinutes, nextExam)` ke
`Promise.all`, dan pasang `<TodayPlan tasks={plan.tasks} />` tepat setelah grid statistik.
