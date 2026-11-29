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

type YouTubePlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  destroy: () => void;
  loadVideoById: (videoId: string) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getIframe: () => HTMLIFrameElement;
};

type YouTubePlayerOptions = {
  width: string;
  height: string;
  videoId: string;
  playerVars: { autoplay: number; controls: number; playsinline: number; rel: number; origin: string };
  events: {
    onReady: (event: { target: YouTubePlayer }) => void;
    onStateChange: (event: { data: number; target: YouTubePlayer }) => void;
  };
};

type YouTubeApi = { Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayer };

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YOUTUBE_API_URL = "https://www.youtube.com/iframe_api";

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
  const playerTargetRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const playerTrackIdRef = useRef<string | null>(null);
  const playNextRef = useRef<() => void>(() => {});
  const [apiReady, setApiReady] = useState(false);
  const [apiFailed, setApiFailed] = useState(false);
  const [track, setTrack] = useState<AuthorizedTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!track || apiReady || apiFailed) return;
    if (window.YT) {
      setApiReady(true);
      return;
    }
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT) setApiReady(true);
      else setApiFailed(true);
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${YOUTUBE_API_URL}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = YOUTUBE_API_URL;
      script.async = true;
      script.onerror = () => setApiFailed(true);
      document.head.appendChild(script);
    }
    return () => { window.onYouTubeIframeAPIReady = previousReady; };
  }, [apiFailed, apiReady, track]);

  useEffect(() => {
    if (!track || !apiReady || !playerTargetRef.current || !window.YT) return;
    if (playerRef.current) {
      if (playerTrackIdRef.current !== track.id) {
        playerRef.current.loadVideoById(track.videoId);
        playerRef.current.getIframe().title = `${track.title} — ${track.artist}`;
        playerTrackIdRef.current = track.id;
      }
      return;
    }
    const player = new window.YT.Player(playerTargetRef.current, {
      width: "200",
      height: "200",
      videoId: track.videoId,
      playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: (event) => {
          playerRef.current = event.target;
          event.target.getIframe().title = `${track.title} — ${track.artist}`;
          setDuration(event.target.getDuration());
          setPlaying(event.target.getPlayerState() === 1);
        },
        onStateChange: (event) => {
          if (event.data === 1) setPlaying(true);
          if (event.data === 2) setPlaying(false);
          if (event.data === 0) {
            setPlaying(false);
            setCurrentTime(0);
            playNextRef.current();
          }
        },
      },
    });
    playerRef.current = player;
    playerTrackIdRef.current = track.id;
  }, [apiReady, track]);

  const playTrack = useCallback((nextTrack: AuthorizedTrack) => {
    if (track?.id === nextTrack.id && playerRef.current) {
      if (playing) playerRef.current.pauseVideo();
      else playerRef.current.playVideo();
      return;
    }
    setCurrentTime(0);
    setDuration(0);
    setTrack(nextTrack);
    setPlaying(true);
    if (playerRef.current) {
      playerRef.current.loadVideoById(nextTrack.videoId);
      playerRef.current.getIframe().title = `${nextTrack.title} — ${nextTrack.artist}`;
      playerTrackIdRef.current = nextTrack.id;
    }
  }, [playing, track]);

  const togglePlayback = useCallback(() => {
    if (!track) return;
    const nextPlaying = !playing;
    setPlaying(nextPlaying);
    if (nextPlaying) playerRef.current?.playVideo();
    else playerRef.current?.pauseVideo();
  }, [playing, track]);

  const playAtOffset = useCallback((offset: number) => {
    const currentIndex = track ? TANVEER_EVAN_TRACKS.findIndex((item) => item.id === track.id) : -1;
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + offset + TANVEER_EVAN_TRACKS.length) % TANVEER_EVAN_TRACKS.length;
    const nextTrack = TANVEER_EVAN_TRACKS[nextIndex];
    if (nextTrack) playTrack(nextTrack);
  }, [playTrack, track]);

  const playNext = useCallback(() => playAtOffset(1), [playAtOffset]);
  const playPrevious = useCallback(() => playAtOffset(-1), [playAtOffset]);
  useEffect(() => { playNextRef.current = playNext; }, [playNext]);
  const stopPlayback = useCallback(() => {
    playerRef.current?.stopVideo();
    playerRef.current?.destroy();
    playerRef.current = null;
    playerTrackIdRef.current = null;
    setTrack(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  useEffect(() => {
    const poll = window.setInterval(() => {
      const player = playerRef.current;
      if (!track || !player) return;
      const current = player.getCurrentTime();
      const total = player.getDuration();
      if (Number.isFinite(current)) setCurrentTime(current);
      if (Number.isFinite(total)) setDuration(total);
    }, 1000);
    return () => window.clearInterval(poll);
  }, [track]);

  const value: MusicPlayerValue = { track, playing, currentTime, duration, playTrack, togglePlayback, playNext, playPrevious, stopPlayback };

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
      {track && (
        <aside className="fixed bottom-16 left-0 right-0 z-40 border-t border-border bg-card/95 px-2 py-2 shadow-elevated backdrop-blur" aria-label="Persistent music player">
          <div className="mx-auto grid max-w-xl grid-cols-[minmax(0,200px)_minmax(0,1fr)] items-center gap-3">
            {apiFailed ? (
              <a href={track.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex aspect-square w-full max-w-[200px] items-center justify-center border border-border bg-muted px-4 text-center text-xs font-semibold text-primary">YouTube-এ খুলে দেখো</a>
            ) : (
              <div ref={playerTargetRef} className="aspect-square w-full max-w-[200px] overflow-hidden border-0" aria-label={`${track.title} YouTube video player`} />
            )}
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
              </div>
              {duration > 0 && <div className="flex items-center gap-2"><progress value={Math.min(currentTime, duration)} max={duration} aria-label="Playback progress" className="h-1 min-w-0 flex-1 accent-primary" /><span className="shrink-0 whitespace-nowrap text-[9px] tabular-nums text-muted-foreground">{formatTime(currentTime)} / {formatTime(duration)}</span></div>}
              <p className="text-[9px] leading-relaxed text-muted-foreground">Official YouTube player · SPA playback continues while you move around SSC Master AI.</p>
            </div>
          </div>
        </aside>
      )}
    </MusicPlayerContext.Provider>
  );
};