import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, X } from "lucide-react";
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
  keepPlaying: boolean;
  setKeepPlaying: (value: boolean) => void;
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

export const useMusicPlayer = () => {
  const value = useContext(MusicPlayerContext);
  if (!value) throw new Error("useMusicPlayer must be used inside MusicPlayerProvider");
  return value;
};

export const MusicPlayerProvider = ({ children }: { children: ReactNode }) => {
  const playerTargetRef = useRef<HTMLDivElement>(null);
  const [keepPlaying, setKeepPlaying] = useState(true);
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
      width: "96",
      height: "54",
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
    playTrack, togglePlayback, seekTo, setPlayerVolume, toggleShuffle, toggleRepeat, playNext, playPrevious, stopPlayback, keepPlaying, setKeepPlaying,
  };

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
      {track && (
        <aside className="fixed right-2 top-[max(0.5rem,env(safe-area-inset-top))] z-[60] w-56 rounded-2xl border border-border bg-card/95 p-1.5 shadow-elevated backdrop-blur" aria-label="Background music player" data-testid="background-music-player">
          <div className="flex items-center gap-1.5">
            {apiFailed ? (
              <div className="grid h-[54px] w-24 shrink-0 place-items-center rounded-lg border border-border bg-muted px-2 text-center text-[9px] font-medium text-muted-foreground" role="status">
                অ্যাপের ভেতরে প্লেয়ার লোড হয়নি
              </div>
            ) : (
              <div className="h-[54px] w-24 shrink-0 overflow-hidden rounded-lg bg-muted"><div ref={playerTargetRef} aria-label={`${track.title} in-app audio player`} /></div>
            )}
            <div className="min-w-0 flex-1"><p className="truncate text-[10px] font-bold text-foreground">{track.title}</p><p className="truncate text-[9px] text-muted-foreground">{track.artist}</p></div>
          </div>
          <div className="mt-1 flex items-center justify-end gap-1">
            <Button type="button" variant="secondary" size="icon" aria-label={playing ? "Pause song" : "Play song"} onClick={togglePlayback} disabled={apiFailed} className="h-7 w-7 shrink-0 rounded-full">{playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Stop and close player" onClick={stopPlayback} className="h-7 w-7 shrink-0 rounded-full"><X className="h-3.5 w-3.5" /></Button>
          </div>
        </aside>
      )}
    </MusicPlayerContext.Provider>
  );
};