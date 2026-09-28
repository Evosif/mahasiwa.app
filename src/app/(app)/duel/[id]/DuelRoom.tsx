"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Clock, Copy, Crown, Link2, RotateCw, Share2, Swords, X, XCircle } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Mascot } from "@/components/Mascot";
import { api } from "@/lib/fetcher";
import { fmtPoints } from "@/lib/duel-rules";
import { cn } from "@/lib/utils";
import type { DuelView, Person, PlayerView, ReviewItem } from "@/lib/duel";
import { CampusTag, PersonAvatar } from "../parts";

type Served = { i: number; question: string; options: string[]; remainingMs: number } | { done: true };
type Question = Extract<Served, { i: number }>;
type Feedback = { correct: boolean; timedOut: boolean; points: number; score: number; answerIndex: number; explanation: string; finished: boolean };

const soft =
  "inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-primary/50 hover:text-primary pointer-coarse:h-11";
const letter = (i: number) => String.fromCharCode(65 + i);

/** Salin/bagikan tautan (HP: lembar bagikan bawaan; WhatsApp untuk semua). */
function ShareRow({ text, path }: { text: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => location.origin + path;
  async function share() {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text, url: url() }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(`${text} ${url()}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={share} className={soft}>
        {copied ? <Copy className="size-4 text-success" /> : <Link2 className="size-4" />}
        {copied ? "Tautan tersalin" : "Salin tautan"}
      </button>
      <button type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`, "_blank", "noopener")} className={soft}>
        <Share2 className="size-4" /> Kirim lewat WhatsApp
      </button>
    </div>
  );
}

/** Satu sisi papan VS. */
function Side({ p, label, score, crown, empty, right }: { p?: (Person & { playing?: boolean }) | null; label: string; score?: number; crown?: boolean; empty?: string; right?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
      <div className="relative">
        {p ? (
          <PersonAvatar p={p} className="size-16 text-2xl sm:size-20 sm:text-3xl" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-line text-2xl font-bold text-muted sm:size-20">?</span>
        )}
        {crown && <Crown className="pop-in absolute -top-4 left-1/2 size-6 -translate-x-1/2 text-sun" fill="currentColor" aria-label="Pemenang" />}
        {p?.playing && (
          <span className={cn("absolute bottom-0.5 size-3.5 rounded-full border-2 border-card bg-success", right ? "left-0.5" : "right-0.5")} title="Sedang bermain" />
        )}
      </div>
      <div className="w-full min-w-0">
        <p className="truncate text-[15px] font-bold">{p ? p.name : empty}</p>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">{label}</p>
        {p && <CampusTag campus={p.campus} className="mt-1 justify-center" />}
      </div>
      {score !== undefined && <p className="text-2xl font-bold tabular-nums sm:text-3xl">{fmtPoints(score)}</p>}
    </div>
  );
}

function VsBadge() {
  return (
    <span className="btn-3d mt-5 grid size-12 shrink-0 place-items-center rounded-full bg-primary text-sm font-black text-on-primary sm:mt-7 sm:size-14 sm:text-base">
      VS
    </span>
  );
}

/** Keterangan progres lawan. */
function progress(p: PlayerView | undefined, count: number) {
  if (!p) return "Belum bergabung";
  if (p.finished) return "Sudah selesai";
  if (p.playing) return `Sedang bermain · soal ${Math.min(p.pos + 1, count)}/${count}`;
  return p.pos ? `Berhenti di soal ${p.pos}/${count}` : "Belum mulai";
}

/**
 * Ruang duel: lobi (VS, bagikan tautan, terima tantangan) → hitung mundur → soal satu per satu dengan batas waktu
 * (waktu dihitung server) → umpan balik + pembahasan → menunggu lawan → hasil & perbandingan per soal.
 * Skor dan progres lawan dipantau tiap 3 detik selama duel masih berjalan.
 */
export function DuelRoom({ initial, meId, self }: { initial: DuelView; meId: string; self: Person }) {
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [q, setQ] = useState<Question | null>(null);
  const [left, setLeft] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cancel, setCancel] = useState(false);
  const deadline = useRef(0);
  const sent = useRef(-1); // soal yang jawabannya sudah dikirim (cegah kirim ganda saat waktu habis)
  const path = `/duel/${view.id}`;

  const me = view.me >= 0 ? view.players[view.me] : undefined;
  const other = view.me >= 0 ? view.players[1 - view.me] : view.players[0];
  const otherLabel = view.me >= 0 ? "Lawan" : "Penantang";

  async function refresh() {
    try {
      setView(await api<DuelView>(`/api/duels/${view.id}`));
    } catch {}
  }

  const poll = useEffectEvent(() => {
    if (document.visibilityState === "visible") refresh();
  });
  useEffect(() => {
    if (view.status !== "active") return;
    const t = setInterval(() => poll(), 3000);
    return () => clearInterval(t);
  }, [view.status]);

  async function loadNext() {
    setError("");
    try {
      const r = await api<Served>(`/api/duels/${view.id}/next`, { method: "POST" });
      setFb(null);
      setPicked(null);
      if ("done" in r) {
        setQ(null);
        await refresh();
        return;
      }
      sent.current = -1;
      deadline.current = Date.now() + r.remainingMs;
      setLeft(r.remainingMs);
      setQ(r);
    } catch (err) {
      setError((err as Error).message);
      await refresh();
    }
  }

  async function answer(choice: number) {
    if (!q || picked !== null || sent.current === q.i) return;
    sent.current = q.i;
    setPicked(choice);
    try {
      const r = await api<Feedback>(`/api/duels/${view.id}/answer`, { json: { i: q.i, choice } });
      setFb(r);
      setView((v) => ({ ...v, players: v.players.map((p, k) => (k === v.me ? { ...p, score: r.score, pos: q.i + 1 } : p)) }));
    } catch {
      // Sudah terjawab (mis. dua tab): lanjut ke soal yang benar
      await loadNext();
    }
  }

  const onTick = useEffectEvent(() => {
    const l = Math.max(0, deadline.current - Date.now());
    setLeft(l);
    if (l <= 0) answer(-1);
  });
  useEffect(() => {
    if (!q || picked !== null) return;
    const t = setInterval(() => onTick(), 100);
    return () => clearInterval(t);
  }, [q, picked]);

  const onCount = useEffectEvent(() => {
    if (countdown <= 1) {
      setCountdown(0);
      loadNext();
    } else setCountdown(countdown - 1);
  });
  useEffect(() => {
    if (!countdown) return;
    const t = setTimeout(() => onCount(), 750);
    return () => clearTimeout(t);
  }, [countdown]);

  async function start() {
    setBusy(true);
    setError("");
    try {
      if (view.role !== "player") {
        await api(`/api/duels/${view.id}/join`, { method: "POST" });
        await refresh();
      }
      if (me && me.pos > 0) await loadNext();
      else setCountdown(3);
    } catch (err) {
      setError((err as Error).message);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function rematch() {
    setBusy(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>("/api/duels", { json: { rematch: view.id } });
      router.push(`/duel/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  function next() {
    if (fb?.finished) {
      setQ(null);
      setFb(null);
      refresh();
    } else loadNext();
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!q || e.ctrlKey || e.metaKey || e.altKey) return;
    if (fb && e.key === "Enter") {
      e.preventDefault();
      next();
      return;
    }
    if (picked !== null) return;
    const k = e.key.toLowerCase();
    const n = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
    if (n >= 0 && n < q.options.length) answer(n);
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const inviteText = `Aku tantang kamu duel 1vs1 "${view.title}" di mahasiswa.app (${view.count} soal). Berani?`;

  /* ---------------- Hitung mundur ---------------- */
  if (countdown > 0) {
    return (
      <div className="grid min-h-[60dvh] place-items-center max-sm:fixed max-sm:inset-0 max-sm:z-20 max-sm:bg-paper">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">Siap-siap</p>
          <p key={countdown} className="pop-in mt-2 text-[88px] font-black leading-none text-primary tabular-nums">
            {countdown}
          </p>
          <p className="mt-3 text-sm text-muted">{view.seconds} detik per soal. Cepat &amp; tepat = poin besar.</p>
        </div>
      </div>
    );
  }

  /* ---------------- Mengerjakan ---------------- */
  if (q) {
    const total = view.seconds * 1000;
    const pct = Math.max(0, Math.min(100, (left / total) * 100));
    const urgent = left <= 5000 && !fb;
    return (
      // HP: layar penuh tanpa gulir halaman seperti kuis; hanya isi soal yang bisa digeser
      <div className="duel-play mx-auto max-w-2xl max-sm:fixed max-sm:inset-0 max-sm:z-20 max-sm:flex max-sm:h-dvh max-sm:max-w-none max-sm:flex-col max-sm:bg-paper">
        <div className="flex shrink-0 items-center gap-3 rounded-3xl border-2 border-line bg-card p-3 max-sm:m-3 max-sm:ml-[68px] max-sm:rounded-2xl max-sm:p-2.5 sm:mb-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {me && <PersonAvatar p={me} className="size-9 text-sm" />}
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted">Kamu</p>
              <p className="text-[17px] font-bold tabular-nums text-primary">{fmtPoints(me?.score ?? 0)}</p>
            </div>
          </div>
          <p className="shrink-0 text-center text-[13px] font-bold tabular-nums text-muted">
            {q.i + 1}/{view.count}
          </p>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted">{other?.name.split(" ")[0] ?? "Lawan"}</p>
              <p className="text-[17px] font-bold tabular-nums">{other ? fmtPoints(other.score) : "–"}</p>
            </div>
            {other ? <PersonAvatar p={other} className="size-9 text-sm" /> : <span className="grid size-9 place-items-center rounded-full border-2 border-dashed border-line text-muted">?</span>}
          </div>
        </div>

        <div className="max-sm:min-h-0 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:px-4 max-sm:pb-4">
          <div className="mb-4 flex items-center gap-3" role="timer" aria-label={`Sisa waktu ${Math.ceil(left / 1000)} detik`}>
            <Clock className={cn("size-4 shrink-0", urgent ? "text-danger" : "text-muted")} />
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-raised">
              <div className={cn("h-full rounded-full transition-[width] duration-100 ease-linear", urgent ? "bg-danger" : "bg-primary")} style={{ width: `${pct}%` }} />
            </div>
            <span className={cn("w-7 text-right text-sm font-bold tabular-nums", urgent ? "text-danger" : "text-muted")}>{Math.ceil(left / 1000)}</span>
          </div>

          <section key={q.i} className="fade-up sm:rounded-3xl sm:border-2 sm:border-line sm:bg-card sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-primary">Soal {q.i + 1}</p>
            <p className="mt-2 text-[17px] font-semibold leading-relaxed">{q.question}</p>
            <div className="mt-4 space-y-2 sm:mt-5">
              {q.options.map((o, j) => {
                const state = fb ? (j === fb.answerIndex ? "right" : j === picked ? "wrong" : "idle") : j === picked ? "picked" : "idle";
                return (
                  <button
                    key={j}
                    type="button"
                    onClick={() => answer(j)}
                    disabled={picked !== null}
                    className={cn(
                      "flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 bg-card px-4 py-3 text-left text-[15px] leading-snug transition-colors disabled:cursor-default",
                      state === "right" && "border-success bg-success-soft",
                      state === "wrong" && "border-danger bg-danger-soft",
                      state === "picked" && "border-primary bg-primary-soft",
                      state === "idle" && cn("border-line", picked === null ? "hover:border-primary/50" : "opacity-70"),
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-full border-2 border-line text-xs font-bold text-muted",
                        state === "picked" && "border-primary bg-primary text-on-primary",
                        state === "right" && "border-success bg-success text-white",
                        state === "wrong" && "border-danger bg-danger text-white",
                      )}
                    >
                      {letter(j)}
                    </span>
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>

            {fb && (
              <div role="status" className={cn("pop-in mt-4 rounded-2xl border-2 p-4", fb.correct ? "border-success/40 bg-success-soft" : "border-danger/30 bg-danger-soft")}>
                <p className={cn("flex items-center gap-2 font-bold", fb.correct ? "text-success" : "text-danger")}>
                  {fb.correct ? <CheckCircle2 className="size-5 shrink-0" /> : <XCircle className="size-5 shrink-0" />}
                  {fb.correct ? `Tepat! +${fmtPoints(fb.points)} poin` : fb.timedOut ? "Waktu habis." : "Belum tepat."}
                  {!fb.correct && <span className="font-semibold">Jawabannya {letter(fb.answerIndex)}.</span>}
                </p>
                {fb.explanation && <p className="mt-1.5 text-sm leading-relaxed text-ink">{fb.explanation}</p>}
              </div>
            )}
          </section>
        </div>

        <div className="shrink-0 max-sm:border-t-2 max-sm:border-line max-sm:bg-paper max-sm:p-3 sm:mt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted max-sm:hidden">{fb ? "Enter = lanjut" : "Tombol 1–4 atau A–D untuk menjawab"}</p>
            <Button size="lg" onClick={next} disabled={!fb} className="max-sm:flex-1">
              {!fb ? "Pilih jawaban" : fb.finished ? "Lihat hasil" : (
                <>
                  Soal berikutnya <ChevronRight className="size-4" />
                </>
              )}
            </Button>
          </div>
          <div className="mt-2 empty:hidden">
            <ErrorText>{error}</ErrorText>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- Lobi / menunggu / hasil ---------------- */
  const done = view.status === "done";
  const closed = view.status === "expired" || view.status === "cancelled";
  const iFinished = !!me?.finished;
  const won = done && view.winnerId === meId;
  const draw = done && !view.winnerId;
  const winner = (p?: PlayerView) => done && !!p && view.winnerId === p.id;
  const showScores = iFinished || done || view.role === "full";

  // Selisih skor untuk teks hasil: kalah tipis (≤ 1 jawaban benar = 500 poin) dibingkai "nyaris menang" supaya ingin balas
  const gap = done && me && other ? Math.abs(me.score - other.score) : 0;
  const rival = other?.name.split(" ")[0] ?? "lawan";
  const close = !won && !draw && gap <= 500;

  let headline: React.ReactNode = null;
  if (done && me) {
    headline = (
      <div className="text-center">
        <Mascot pose={won ? "champion" : draw ? "shrug" : "duel-lose"} size="lg" className="mx-auto mb-1" />
        <p className={cn("text-[26px] font-bold leading-tight sm:text-[30px]", won && "text-primary")}>
          {won ? "Kamu menang!" : draw ? "Seri!" : close ? "Tipis banget!" : "Kamu kalah"}
        </p>
        <p className="mt-1 text-sm text-muted">
          {won
            ? `Unggul ${fmtPoints(gap)} poin dari ${rival}. Pertahankan gelarmu!`
            : draw
              ? "Skor kalian sama persis. Tentukan siapa yang lebih paham!"
              : close
                ? `Cuma kalah ${fmtPoints(gap)} poin dari ${rival}. Satu jawaban benar lagi bisa membalikkan hasil.`
                : `${rival} unggul kali ini. Baca pembahasannya, lalu balas!`}
          {me.xp > 0 && <span className="font-semibold text-primary"> +{me.xp} XP</span>}
        </p>
      </div>
    );
  } else if (iFinished) {
    headline = (
      <p className="text-center text-sm text-muted">
        Skormu <b className="text-ink">{fmtPoints(me!.score)}</b>. {other ? `Menunggu ${other.name.split(" ")[0]} menyelesaikan duel…` : "Menunggu lawan menerima tantangan…"}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/duel" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
        <ChevronLeft className="size-4" /> Duel
      </Link>

      <section className="fade-up rounded-3xl border-2 border-line bg-card p-5 sm:p-7">
        {headline && <div className="mb-5">{headline}</div>}
        <div className="flex items-start gap-3 sm:gap-6">
          {view.me >= 0 ? (
            <>
              <Side p={me} label="Kamu" score={showScores ? me?.score : undefined} crown={winner(me)} />
              <VsBadge />
              <Side
                p={other}
                label={other ? progress(other, view.count) : view.invited ? "Ditantang" : "Menunggu lawan"}
                empty={view.invited?.name ?? "Siapa pun"}
                score={showScores && other ? other.score : undefined}
                crown={winner(other)}
                right
              />
            </>
          ) : (
            <>
              <Side p={other} label={otherLabel} score={view.role === "full" ? other?.score : undefined} crown={winner(other)} />
              <VsBadge />
              {view.role === "full" ? (
                <Side p={view.players[1]} label="Lawan" score={view.players[1]?.score} crown={winner(view.players[1])} right />
              ) : (
                <Side p={self} label="Kamu" right />
              )}
            </>
          )}
        </div>

        <div className="mt-6 rounded-2xl bg-paper px-4 py-3 text-sm">
          <p className="font-semibold">{view.title}</p>
          <p className="mt-0.5 text-muted">
            {view.chapterLabel} · {view.count} soal · {view.seconds} detik/soal
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {closed ? (
            <p className="rounded-2xl bg-raised px-4 py-3 text-center text-sm text-muted">
              {view.status === "cancelled" ? "Duel ini dibatalkan." : "Tantangan ini sudah kedaluwarsa (lebih dari 3 hari)."}
            </p>
          ) : done ? (
            <div className="flex flex-wrap justify-center gap-2">
              {me && (
                <Button size={won ? undefined : "lg"} onClick={rematch} loading={busy}>
                  {won ? <RotateCw className="size-4" /> : <Swords className="size-4" />}
                  {won ? "Tanding ulang" : draw ? "Tentukan pemenang" : "Balas sekarang"}
                </Button>
              )}
              {me && other && (
                <ShareRowResult
                  text={
                    won
                      ? `Aku menang duel "${view.title}" lawan ${other.name} (${fmtPoints(me.score)}–${fmtPoints(other.score)}) di mahasiswa.app. Siapa berikutnya?`
                      : `Duel "${view.title}" lawan ${other.name}: ${fmtPoints(me.score)}–${fmtPoints(other.score)} di mahasiswa.app.`
                  }
                />
              )}
              <Link href="/duel" className={cn(soft, "h-auto rounded-xl px-5 py-2.5 text-sm pointer-coarse:min-h-[44px]")}>
                <Swords className="size-4" /> Duel lain
              </Link>
            </div>
          ) : view.role === "full" ? (
            <p className="text-center text-sm text-muted">
              Tantangan ini sudah diterima orang lain.{" "}
              <Link href="/duel" className="font-semibold text-primary hover:underline">
                Buat duel sendiri
              </Link>
            </p>
          ) : iFinished ? (
            !other && <ShareRow text={inviteText} path={path} />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button size="lg" onClick={start} loading={busy} className="min-w-[200px] max-sm:flex-1">
                  <Swords className="size-4" />
                  {view.role === "player" ? (me && me.pos > 0 ? `Lanjutkan (soal ${me.pos + 1}/${view.count})` : "Mulai duel") : "Terima tantangan"}
                </Button>
                {view.role === "invited" && (
                  <Button variant="ghost" size="lg" onClick={() => setCancel(true)}>
                    <X className="size-4" /> Tolak
                  </Button>
                )}
              </div>
              {view.creator && !other && (
                <div className="border-t-2 border-line pt-4">
                  <p className="mb-2.5 text-center text-[13px] text-muted">
                    {view.invited ? `${view.invited.name} akan melihat tantangan ini di menu Duel. Kamu juga bisa mengirim tautannya:` : view.open ? "Tantangan ini tampil di daftar Tantangan terbuka. Atau kirim tautannya ke teman:" : "Kirim tautan ini ke temanmu. Kamu boleh main duluan."}
                  </p>
                  <div className="flex justify-center">
                    <ShareRow text={inviteText} path={path} />
                  </div>
                  <p className="mt-3 text-center">
                    <button type="button" onClick={() => setCancel(true)} className="text-[13px] font-semibold text-muted hover:text-danger">
                      Batalkan duel
                    </button>
                  </p>
                </div>
              )}
            </>
          )}
          <div className="empty:hidden">
            <ErrorText>{error}</ErrorText>
          </div>
        </div>
      </section>

      {!showScores && !closed && (
        <p className="px-2 text-center text-xs leading-relaxed text-muted">
          Soal sama untuk kalian berdua. Benar = 500 poin + bonus cepat hingga 500. Menang +15 XP, seri +8, kalah tetap +5 XP karena sudah berlatih.
        </p>
      )}

      {view.review && <Review items={view.review} otherName={other?.name.split(" ")[0]} chapterHref={view.materialId ? `/materi/${view.materialId}/bab` : undefined} />}

      <ConfirmDialog
        open={cancel}
        title={view.role === "invited" ? "Tolak tantangan?" : "Batalkan duel?"}
        message={view.role === "invited" ? "Penantang tidak akan bisa melanjutkan duel ini." : "Tautan duel ini tidak akan bisa dipakai lagi."}
        confirmLabel={view.role === "invited" ? "Tolak" : "Batalkan"}
        onClose={() => setCancel(false)}
        onConfirm={async () => {
          await api(`/api/duels/${view.id}`, { method: "DELETE" });
          router.push("/duel");
          router.refresh();
        }}
      />
    </div>
  );
}

/** Bagikan hasil duel (adu gengsi). */
function ShareRowResult({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <button type="button" onClick={share} className={cn(soft, "h-auto rounded-xl px-5 py-2.5 text-sm pointer-coarse:min-h-[44px]")}>
      <Share2 className="size-4" /> {copied ? "Tersalin" : "Bagikan hasil"}
    </button>
  );
}

/** Pembahasan per soal: jawabanku, hasil lawan (bila sudah menjawab), kunci, dan penjelasan. */
function Review({ items, otherName, chapterHref }: { items: ReviewItem[]; otherName?: string; chapterHref?: string }) {
  return (
    <>
      <h2 className="pt-2 font-bold">Pembahasan</h2>
      {items.map((it, n) => {
        const ok = it.mine?.answer === it.answerIndex;
        const theirOk = it.theirs && it.theirs.answer === it.answerIndex;
        return (
          <article key={n} className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
            <p className="flex gap-2 font-semibold">
              {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-danger" />}
              <span>
                {n + 1}. {it.question}
              </span>
            </p>
            <ul className="mt-3 space-y-1.5">
              {it.options.map((o, j) => (
                <li
                  key={j}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-sm",
                    j === it.answerIndex ? "border-success/50 bg-success-soft" : j === it.mine?.answer ? "border-danger/40 bg-danger-soft" : "border-line",
                  )}
                >
                  {letter(j)}. {o}
                </li>
              ))}
            </ul>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold">
              <span className={ok ? "text-success" : "text-danger"}>
                Kamu: {it.mine?.answer === -1 ? "waktu habis" : ok ? "benar" : "salah"} · {fmtPoints(it.mine?.points ?? 0)} poin
              </span>
              {it.theirs && (
                <span className={theirOk ? "text-success" : "text-danger"}>
                  {otherName ?? "Lawan"}: {it.theirs.answer === -1 ? "waktu habis" : theirOk ? "benar" : "salah"} · {fmtPoints(it.theirs.points)} poin
                </span>
              )}
            </div>
            {it.explanation && (
              <p className="mt-3 rounded-xl bg-paper p-3 text-sm leading-relaxed">
                <span className="font-semibold">Pembahasan: </span>
                {it.explanation}
              </p>
            )}
            {!ok && chapterHref && typeof it.chapter === "number" && (
              <Link href={`${chapterHref}/${it.chapter + 1}`} className={cn(soft, "mt-2.5")}>
                <BookOpen className="size-4" /> Baca Bab {it.chapter + 1}
              </Link>
            )}
          </article>
        );
      })}
    </>
  );
}
