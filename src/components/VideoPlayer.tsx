"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Hls from "hls.js";
import { updateWatchProgress } from "@/app/actions/catalog";
import TheatreSync from "@/components/TheatreSync";

const AUDIO_OPTIONS = ["Stereo", "5.1 Surround", "Dolby Atmos"] as const;
const QUALITY_OPTIONS = ["Auto", "4K Ultra HD", "1080p Full HD", "720p HD"] as const;
const SUBTITLE_OPTIONS = ["Off", "English", "Spanish", "Hindi", "French"] as const;
const PREFS_KEY = "cineverse-player-prefs";

export default function VideoPlayer({
  titleId,
  episodeId,
  hlsManifestUrl,
  videoUrl,
  startAt,
  backHref,
  heading,
  theatreMode = false,
  showtime,
}: {
  titleId: string;
  episodeId?: string;
  // Adaptive-bitrate manifest, preferred when playable. Today every title's
  // hlsManifestUrl is just a copy of its plain-MP4 videoUrl (see
  // prisma/schema.prisma), so hls.js will fail to parse it as HLS and this
  // falls back to videoUrl below — that fallback is what actually plays the
  // demo's content right now. Once real .m3u8 manifests exist, this starts
  // adaptively streaming with no further changes needed here.
  hlsManifestUrl: string;
  videoUrl: string;
  startAt: number;
  backHref: string;
  heading: string;
  theatreMode?: boolean;
  showtime?: { id: string; startsAtMs: number; durationMinutes: number };
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audio, setAudio] = useState<(typeof AUDIO_OPTIONS)[number]>("Dolby Atmos");
  const [quality, setQuality] = useState<(typeof QUALITY_OPTIONS)[number]>("Auto");
  const [subtitle, setSubtitle] = useState<(typeof SUBTITLE_OPTIONS)[number]>("Off");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: syncing local state from localStorage (an external system) on mount
      if (saved.audio) setAudio(saved.audio);
      if (saved.quality) setQuality(saved.quality);
      if (saved.subtitle) setSubtitle(saved.subtitle);
    } catch {
      // ignore malformed prefs
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ audio, quality, subtitle }));
  }, [audio, quality, subtitle]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;

    if (Hls.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        // Not actually a parseable HLS manifest (every hlsManifestUrl today
        // is a placeholder MP4, not real HLS) or a genuine network/media
        // error — fall back to direct playback so the demo keeps working.
        // A real .m3u8 URL here would instead just keep streaming.
        hls?.destroy();
        hls = null;
        video.src = videoUrl;
        video.play().catch(() => {});
      });
      hls.loadSource(hlsManifestUrl);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari/iOS have native HLS support and don't need hls.js at all.
      video.src = hlsManifestUrl;
    } else {
      video.src = videoUrl;
    }

    return () => {
      hls?.destroy();
    };
  }, [hlsManifestUrl, videoUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onLoaded = () => {
      if (startAt > 0 && startAt < video.duration - 5) {
        video.currentTime = startAt;
      }
    };

    const save = () => {
      const t = Math.floor(video.currentTime);
      if (Math.abs(t - lastSaved.current) >= 5) {
        lastSaved.current = t;
        updateWatchProgress(titleId, t, episodeId);
      }
    };

    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("timeupdate", save);
    video.addEventListener("pause", save);

    return () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("timeupdate", save);
      video.removeEventListener("pause", save);
      save();
    };
  }, [titleId, episodeId, startAt]);

  return (
    <div className="relative min-h-dvh bg-black">
      <div className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-center gap-3 sm:left-8 sm:top-6">
        <Link
          href={backHref}
          className="flex min-h-11 items-center gap-2 rounded-md bg-black/50 px-3 py-2 text-sm text-white backdrop-blur hover:bg-black/70"
        >
          ← Back
        </Link>
        {theatreMode && (
          <span className="cv-gradient-bg rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-black">
            Theatre
          </span>
        )}
      </div>

      <div className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 sm:right-8 sm:top-6">
        <button
          onClick={() => setSettingsOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-md bg-black/50 text-lg text-white backdrop-blur hover:bg-black/70"
          aria-label="Playback settings"
        >
          ⚙
        </button>

        {settingsOpen && (
          <div className="absolute right-0 mt-2 w-72 rounded-lg border border-border bg-surface/95 p-4 backdrop-blur">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Subtitles
            </p>
            <div className="flex flex-col gap-1.5">
              {SUBTITLE_OPTIONS.map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/5"
                >
                  <input
                    type="radio"
                    name="subtitle"
                    checked={subtitle === opt}
                    onChange={() => setSubtitle(opt)}
                    className="accent-accent"
                  />
                  {opt}
                </label>
              ))}
            </div>

            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Audio
            </p>
            <div className="flex flex-col gap-1.5">
              {AUDIO_OPTIONS.map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/5"
                >
                  <input
                    type="radio"
                    name="audio"
                    checked={audio === opt}
                    onChange={() => setAudio(opt)}
                    className="accent-accent"
                  />
                  {opt}
                </label>
              ))}
            </div>

            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
              Video Quality
            </p>
            <div className="flex flex-col gap-1.5">
              {QUALITY_OPTIONS.map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/5"
                >
                  <input
                    type="radio"
                    name="quality"
                    checked={quality === opt}
                    onChange={() => setQuality(opt)}
                    className="accent-accent"
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* No src here — set imperatively above via hls.js or a direct
          fallback, since the right source depends on runtime feature
          detection (Hls.isSupported(), Safari's native HLS support). */}
      <video ref={videoRef} controls autoPlay className="h-dvh w-full" />
      <p className="pointer-events-none absolute inset-x-0 top-[calc(max(1rem,env(safe-area-inset-top))+3.5rem)] hidden px-4 text-center text-xs text-muted portrait:block sm:portrait:hidden">
        Rotate your phone or tap fullscreen for a bigger picture.
      </p>

      {showtime && (
        <TheatreSync
          showtimeId={showtime.id}
          startsAtMs={showtime.startsAtMs}
          durationMinutes={showtime.durationMinutes}
        />
      )}

      <div className="pointer-events-none absolute bottom-4 left-4 text-xs text-muted sm:left-8">
        {heading}
        <span className="ml-2 text-accent">
          · {subtitle !== "Off" ? `${subtitle} Subtitles · ` : ""}
          {audio}
          {theatreMode ? ` · ${quality}` : ""}
        </span>
      </div>
    </div>
  );
}
