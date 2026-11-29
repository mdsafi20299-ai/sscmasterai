import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Music2, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TANVEER_EVAN_TRACKS, type AuthorizedTrack } from "@/data/tanveerEvanTracks";

type MusicPlayerValue = {
  track: AuthorizedTrack | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  playTrack: (track: AuthorizedTrack) => void;
  togglePlayback: () => void;
  playNext: () => void;
  playPrevious: () => void;
  stopPlayback: () => void;
};

const MusicPlayerContext = createContext<MusicPlayerValue | null>(null);
const YOUTUBE_ORIGIN = "https://www.youtube-nocookie.com";

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};

export const useMusicPlayer = () => {
  const value = useContext(MusicPlayerContext);
  if (!value) throw new Error("useMusicPlayer must be used inside MusicPlayerProvider");
  return value;
};

export const MusicPlayerProvider = ({ children }: { children: ReactNode }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [track, setTrack] = useState<AuthorizedTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const sendCommand = useCallback((func: string) => {
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), YOUTUBE_ORIGIN);
  }, []);

  const playTrack = useCallback((nextTrack: AuthorizedTrack) => {
    setCurrentTime(0);
    setDuration(0);
    setTrack(nextTrack);
    setPlaying(true);
  }, []);

  const togglePlayback = useCallback(() => {
    if (!track) return;
    const nextPlaying = !playing;
    setPlaying(nextPlaying);
    sendCommand(nextPlaying ? "playVideo" : "pauseVideo");
  }, [playing, sendCommand, track]);

  const playAtOffset = useCallback((offset: number) => {
    const currentIndex = track ? TANVEER_EVAN_TRACKS.findIndex((item) => item.id === track.id) : -1;
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + offset + TANVEER_EVAN_TRACKS.length) % TANVEER_EVAN_TRACKS.length;
    const nextTrack = TANVEER_EVAN_TRACKS[nextIndex];
    if (nextTrack) playTrack(nextTrack);
  }, [playTrack, track]);

  const playNext = useCallback(() => playAtOffset(1), [playAtOffset]);
  const playPrevious = useCallback(() => playAtOffset(-1), [playAtOffset]);
  const stopPlayback = useCallback(() => {
    sendCommand("stopVideo");
    setTrack(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [sendCommand]);

  useEffect(() => {
    if (!track) return;
    const poll = window.setInterval(() => {
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "getCurrentTime", args: [] }), YOUTUBE_ORIGIN);
      iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "getDuration", args: [] }), YOUTUBE_ORIGIN);
    }, 1000);
    return () => window.clearInterval(poll);
  }, [track]);

  useEffect(() => {
    const receivePlayerState = (event: MessageEvent<unknown>) => {
      const source = iframeRef.current?.contentWindow;
      if (event.source !== source || (event.origin !== YOUTUBE_ORIGIN && event.origin !== "https://www.youtube.com")) return;
      let payload: unknown = event.data;
      if (typeof payload === "string") {
        try { payload = JSON.parse(payload) as unknown; } catch { return; }
      }
      if (typeof payload !== "object" || payload === null) return;
      const message = payload as { event?: unknown; info?: unknown };
      if (message.event !== "infoDelivery" || typeof message.info !== "object" || message.info === null) return;
      const info = message.info as { currentTime?: unknown; duration?: unknown; playerState?: unknown };
      if (typeof info.currentTime === "number" && Number.isFinite(info.currentTime)) setCurrentTime(info.currentTime);
      if (typeof info.duration === "number" && Number.isFinite(info.duration)) setDuration(info.duration);
      if (info.playerState === 1) setPlaying(true);
      if (info.playerState === 2) setPlaying(false);
      if (info.playerState === 0) playNext();
    };
    window.addEventListener("message", receivePlayerState);
    return () => window.removeEventListener("message", receivePlayerState);
  }, [playNext]);

  const value: MusicPlayerValue = { track, playing, currentTime, duration, playTrack, togglePlayback, playNext, playPrevious, stopPlayback };

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
      {track && (
        <aside className="fixed bottom-16 left-0 right-0 z-40 border-t border-border bg-card/95 px-2 py-2 shadow-elevated backdrop-blur" aria-label="Persistent music player">
          <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,200px)_minmax(0,1fr)] items-center gap-3">
            <iframe
              key={track.id}
              ref={iframeRef}
              title={`${track.title} — ${track.artist}`}
              src={`${YOUTUBE_ORIGIN}/embed/${encodeURIComponent(track.videoId)}?autoplay=1&controls=1&enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(typeof window === "undefined" ? "" : window.location.origin)}`}
              width="200"
              height="200"
              allow="autoplay; encrypted-media; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              className="aspect-square w-full max-w-[200px] border-0"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex items-start gap-2">
                <Music2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{track.title}</p><p className="truncate text-[10px] text-muted-foreground">{track.artist}</p></div>
                <Button type="button" variant="ghost" size="icon" aria-label="Stop and close player" title="Stop" onClick={stopPlayback} className="h-7 w-7 shrink-0"><X className="h-4 w-4" /></Button>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Previous song" title="Previous" onClick={playPrevious} className="h-8 w-8"><SkipBack className="h-4 w-4" /></Button>
                <Button type="button" variant="secondary" size="icon" aria-label={playing ? "Pause song" : "Play song"} title={playing ? "Pause" : "Play"} onClick={togglePlayback} className="h-8 w-8">{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Next song" title="Next" onClick={playNext} className="h-8 w-8"><SkipForward className="h-4 w-4" /></Button>
                <span className="ml-auto text-[10px] tabular-nums text-muted-foreground">{formatTime(currentTime)} / {formatTime(duration)}</span>
              </div>
              <p className="text-[9px] leading-relaxed text-muted-foreground">Official YouTube player · SPA playback continues while you move around SSC Master AI.</p>
            </div>
          </div>
        </aside>
      )}
    </MusicPlayerContext.Provider>
  );
};