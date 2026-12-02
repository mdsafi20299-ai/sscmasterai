ALTER TABLE public.music_songs
  ADD COLUMN IF NOT EXISTS genre text;

COMMENT ON COLUMN public.music_songs.genre IS 'Optional genre label used for music-library search and display.';

ALTER TABLE public.reels_videos
  ADD COLUMN IF NOT EXISTS music_song_id text REFERENCES public.music_songs(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.reels_videos.music_song_id IS 'Optional attribution to an active official song in the music catalogue; playback remains with the official provider.';