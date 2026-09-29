/** Tanggal di aplikasi ini memakai WIB (UTC+7). Aman dipakai di klien & server. */
const WIB_MS = 7 * 3600_000;

/** Tanggal WIB (YYYY-MM-DD) dari Date. */
export const dayWIB = (d: Date | string = new Date()) => new Date(new Date(d).getTime() + WIB_MS).toISOString().slice(0, 10);

/** Tanggal WIB hari ini, atau `offsetDays` hari sebelumnya. */
export const todayWIB = (offsetDays = 0) => dayWIB(new Date(Date.now() - offsetDays * 86_400_000));

/** Awal hari (00:00 WIB) dari tanggal YYYY-MM-DD; bawaan hari ini. */
export const startOfDayWIB = (day = todayWIB()) => new Date(`${day}T00:00:00+07:00`);

/** Tanggal YYYY-MM-DD digeser `n` hari. */
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
