import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Music2, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUTHORIZED_MUSIC_TRACKS, type AuthorizedTrack } from "@/data/tanveerEvanTracks";

type MusicPlayerValue = {
  track: AuthorizedTrack | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: boolean;
  playTrack: (track: AuthorizedTrack, queue?: AuthorizedTrack[]) => void;
  togglePlayback: () => void;
  seekTo: (seconds: number) => void;
  setPlayerVolume: (volume: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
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
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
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
  const shuffleRef = useRef(false);
  const repeatRef = useRef(false);
  const [apiReady, setApiReady] = useState(false);
  const [apiFailed, setApiFailed] = useState(false);
  const [track, setTrack] = useState<AuthorizedTrack | null>(null);
  const [trackQueue, setTrackQueue] = useState<AuthorizedTrack[]>(AUTHORIZED_MUSIC_TRACKS);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(80);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  useEffect(() => { shuffleRef.current = shuffle; }, [shuffle]);
  useEffect(() => { repeatRef.current = repeat; }, [repeat]);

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
      width: "160",
      height: "90",
      videoId: track.videoId,
      playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: (event) => {
          playerRef.current = event.target;
          event.target.getIframe().title = `${track.title} — ${track.artist}`;
          setDuration(event.target.getDuration());
          setPlaying(event.target.getPlayerState() === 1);
          setVolume(event.target.getVolume());
        },
        onStateChange: (event) => {
          if (event.data === 1) setPlaying(true);
          if (event.data === 2) setPlaying(false);
          if (event.data === 0) {
            if (repeatRef.current) {
              event.target.seekTo(0, true);
              event.target.playVideo();
              setCurrentTime(0);
            } else {
              setPlaying(false);
              setCurrentTime(0);
              playNextRef.current();
            }
          }
        },
      },
    });
    playerRef.current = player;
    playerTrackIdRef.current = track.id;
  }, [apiReady, track]);

  const playTrack = useCallback((nextTrack: AuthorizedTrack, requestedQueue: AuthorizedTrack[] = trackQueue) => {
    setTrackQueue(requestedQueue.some((item) => item.id === nextTrack.id) ? requestedQueue : [...requestedQueue, nextTrack]);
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
  }, [playing, track, trackQueue]);

  const togglePlayback = useCallback(() => {
    if (!track) return;
    const nextPlaying = !playing;
    setPlaying(nextPlaying);
    if (nextPlaying) playerRef.current?.playVideo();
    else playerRef.current?.pauseVideo();
  }, [playing, track]);

  const playAtOffset = useCallback((offset: number) => {
    const queue = trackQueue.length ? trackQueue : AUTHORIZED_MUSIC_TRACKS;
    const currentIndex = track ? queue.findIndex((item) => item.id === track.id) : -1;
    const nextIndex = shuffleRef.current && offset > 0 && queue.length > 1
      ? (() => {
          const candidates = queue.map((_, index) => index).filter((index) => index !== currentIndex);
          return candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
        })()
      : currentIndex < 0 ? 0 : (currentIndex + offset + queue.length) % queue.length;
    const nextTrack = queue[nextIndex];
    if (nextTrack) playTrack(nextTrack);
  }, [playTrack, track, trackQueue]);

  const playNext = useCallback(() => playAtOffset(1), [playAtOffset]);
  const playPrevious = useCallback(() => playAtOffset(-1), [playAtOffset]);
  useEffect(() => { playNextRef.current = playNext; }, [playNext]);

  const seekTo = useCallback((seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return;
    playerRef.current?.seekTo(seconds, true);
    setCurrentTime(seconds);
  }, []);

  const setPlayerVolume = useCallback((nextVolume: number) => {
    const safeVolume = Math.max(0, Math.min(100, Math.round(nextVolume)));
    setVolume(safeVolume);
    playerRef.current?.setVolume(safeVolume);
  }, []);

  const toggleShuffle = useCallback(() => setShuffle((current) => !current), []);
  const toggleRepeat = useCallback(() => setRepeat((current) => !current), []);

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

  const value: MusicPlayerValue = {
    track, playing, currentTime, duration, volume, shuffle, repeat,
    playTrack, togglePlayback, seekTo, setPlayerVolume, toggleShuffle, toggleRepeat, playNext, playPrevious, stopPlayback,
  };

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
      {track && (
        <aside className="fixed bottom-16 left-0 right-0 z-40 border-t border-border bg-card/95 px-2 py-2 shadow-elevated backdrop-blur" aria-label="Persistent music player">
          <div className="mx-auto grid max-w-2xl grid-cols-[minmax(0,160px)_minmax(0,1fr)] items-center gap-3">
            {apiFailed ? (
              <a href={track.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex aspect-video w-full max-w-[160px] items-center justify-center border border-border bg-muted px-4 text-center text-xs font-semibold text-primary">YouTube-এ খুলে দেখো</a>
            ) : (
              <div ref={playerTargetRef} className="aspect-video w-full max-w-[160px] overflow-hidden border-0" aria-label={`${track.title} YouTube video player`} />
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex items-start gap-2">
                <Music2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{track.title}</p><p className="truncate text-[10px] text-muted-foreground">{track.artist}</p></div>
                <Button type="button" variant="ghost" size="icon" aria-label="Stop and close player" title="Stop" onClick={stopPlayback} className="h-7 w-7 shrink-0"><X className="h-4 w-4" /></Button>
              </div>
              <div className="flex flex-wrap items-center gap-0.5">
                <Button type="button" variant="ghost" size="icon" aria-label="Previous song" title="Previous" onClick={playPrevious} className="h-7 w-7"><SkipBack className="h-3.5 w-3.5" /></Button>
                <Button type="button" variant="secondary" size="icon" aria-label={playing ? "Pause song" : "Play song"} title={playing ? "Pause" : "Play"} onClick={togglePlayback} className="h-7 w-7">{playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Next song" title="Next" onClick={playNext} className="h-7 w-7"><SkipForward className="h-3.5 w-3.5" /></Button>
                <Button type="button" variant={shuffle ? "secondary" : "ghost"} size="icon" aria-label={shuffle ? "Turn shuffle off" : "Turn shuffle on"} aria-pressed={shuffle} title="Shuffle" onClick={toggleShuffle} className="h-7 w-7"><Shuffle className="h-3.5 w-3.5" /></Button>
                <Button type="button" variant={repeat ? "secondary" : "ghost"} size="icon" aria-label={repeat ? "Turn repeat off" : "Turn repeat on"} aria-pressed={repeat} title="Repeat" onClick={toggleRepeat} className="h-7 w-7"><Repeat className="h-3.5 w-3.5" /></Button>
              </div>
              {duration > 0 && <div className="flex items-center gap-1"><span className="shrink-0 text-[8px] tabular-nums text-muted-foreground">{formatTime(currentTime)}</span><input type="range" min={0} max={duration} step={1} value={Math.min(currentTime, duration)} onChange={(event) => seekTo(Number(event.target.value))} aria-label="Seek song" className="h-1 min-w-0 flex-1 accent-primary" /><span className="shrink-0 text-[8px] tabular-nums text-muted-foreground">{formatTime(duration)}</span></div>}
              <label className="flex items-center gap-2 text-[9px] text-muted-foreground"><Volume2 className="h-3 w-3" /><input type="range" min={0} max={100} step={1} value={volume} onChange={(event) => setPlayerVolume(Number(event.target.value))} aria-label="Volume" className="h-1 min-w-0 flex-1 accent-primary" /></label>
              <p className="text-[8px] leading-relaxed text-muted-foreground">Official YouTube player · playback continues while you move around SSC Master AI.</p>
            </div>
          </div>
        </aside>
      )}
    </MusicPlayerContext.Provider>
  );
};