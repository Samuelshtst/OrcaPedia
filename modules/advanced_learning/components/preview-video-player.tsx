"use client";

import { useEffect, useState } from "react";
import { CircleAlert, LockKeyhole, Pause, Play, RotateCcw } from "lucide-react";

interface PreviewVideoPlayerProps {
  title: string;
  hasFullAccess: boolean;
  previewEnabled: boolean;
  previewLimitSeconds: number | null;
  totalDurationSeconds?: number;
  onUnlockRequest?: () => void;
}

function fmtSec(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PreviewVideoPlayer({
  title,
  hasFullAccess,
  previewEnabled,
  previewLimitSeconds,
  totalDurationSeconds = 360,
  onUnlockRequest,
}: PreviewVideoPlayerProps) {
  const limit = hasFullAccess
    ? totalDurationSeconds
    : previewEnabled
      ? (previewLimitSeconds ?? 60)
      : 0;

  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [seekBlockedMsg, setSeekBlockedMsg] = useState<string | null>(null);
  const [previewEnded, setPreviewEnded] = useState(false);

  useEffect(() => {
    if (!playing || limit <= 0) return;
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + 5; // 5 detik per tick agar uji preview cepat & terasa nyata
        if (next >= limit) {
          setPlaying(false);
          if (!hasFullAccess) setPreviewEnded(true);
          return limit;
        }
        return next;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing, limit, hasFullAccess]);

  const handleSeek = (targetSec: number) => {
    setSeekBlockedMsg(null);
    if (!hasFullAccess && targetSec > limit) {
      setCurrentSec(limit);
      setPlaying(false);
      setPreviewEnded(true);
      setSeekBlockedMsg(
        `Loncatan melampaui batas preview (${limit} detik) diblokir. Aktifkan akses penuh untuk menonton seluruh video.`
      );
      return;
    }
    setPreviewEnded(false);
    setCurrentSec(targetSec);
  };

  if (!hasFullAccess && !previewEnabled) {
    return (
      <div className="mt-3 flex min-h-44 flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#0F172A] p-6 text-center text-white">
        <LockKeyhole className="h-8 w-8 text-[#F59E0B]" strokeWidth={2} />
        <p className="mt-3 font-semibold">Preview video tidak diaktifkan untuk unit ini</p>
        <p className="mt-1 max-w-md text-xs text-white/70">
          Aktifkan akses penuh melalui paket atau pembelian satuan untuk menonton video.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#0F172A] text-white">
      <div className="relative flex min-h-52 flex-col items-center justify-center p-6 text-center">
        <span className="absolute left-4 top-4 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#80CBC4]">
          {hasFullAccess
            ? "Video Akses Penuh (Simulasi PB-10)"
            : `Preview Video · Batas ${limit} detik`}
        </span>

        {previewEnded && !hasFullAccess ? (
          <div className="max-w-md space-y-3">
            <LockKeyhole className="mx-auto h-8 w-8 text-[#F59E0B]" strokeWidth={2} />
            <p className="font-heading text-lg font-bold">
              Batas preview {limit} detik selesai
            </p>
            <p className="text-xs leading-5 text-white/75">
              Preview video tidak mengurangi kredit Plus maupun mencatat progres belajar. Buka akses penuh untuk melanjutkan.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCurrentSec(0);
                  setPreviewEnded(false);
                  setPlaying(true);
                }}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-white/25 px-4 text-xs font-semibold text-white hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2} />
                Ulangi preview
              </button>
              {onUnlockRequest && (
                <button
                  type="button"
                  onClick={onUnlockRequest}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 text-xs font-semibold text-white hover:bg-[#0B7F75]"
                >
                  Lihat cara buka akses penuh
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? `Jeda ${title}` : `Putar ${title}`}
              className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-[#0D9488] shadow-md"
            >
              {playing ? (
                <Pause className="h-6 w-6" strokeWidth={2} />
              ) : (
                <Play className="h-6 w-6 fill-current" strokeWidth={2} />
              )}
            </button>
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-xs tabular-nums text-white/75">
              {fmtSec(currentSec)} / {fmtSec(totalDurationSeconds)}
              {!hasFullAccess ? ` (batas preview ${fmtSec(limit)})` : ""}
            </p>
          </div>
        )}
      </div>

      {/* Scrub bar dengan penanda batas preview */}
      <div className="border-t border-white/10 bg-[#0B1120] px-4 py-3">
        <input
          type="range"
          min={0}
          max={totalDurationSeconds}
          value={currentSec}
          onChange={(e) => handleSeek(Number(e.target.value))}
          aria-label="Posisi pemutaran video"
          className="min-h-12 w-full accent-[#0D9488]"
        />
        <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums text-white/60">
          <span>00:00</span>
          {!hasFullAccess && (
            <span className="text-[#F59E0B]">Batas preview: {fmtSec(limit)}</span>
          )}
          <span>{fmtSec(totalDurationSeconds)}</span>
        </div>
        {seekBlockedMsg && (
          <p
            role="alert"
            className="mt-2 flex items-start gap-1.5 rounded-lg bg-[#F59E0B]/15 p-2 text-xs text-[#FDE68A]"
          >
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{seekBlockedMsg}</span>
          </p>
        )}
      </div>
    </div>
  );
}
