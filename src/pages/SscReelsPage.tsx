import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Bell, Bookmark, Copy, Grid3X3, Play, UserPlus, Camera, Check, ChevronRight, Clapperboard, Eye, FileVideo2,
  Flame, Heart, ImagePlus, Loader2, MessageCircle, MoreHorizontal, Music2,
  Plus, RefreshCw, Search, Scissors, Send, Share2, ShieldAlert, Sparkles, Upload, UserRound,
  UserRoundPlus, Users, X,
} from "lucide-react";
import { toast } from "sonner";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useSocialMediaUrls } from "@/hooks/useSocialMediaUrls";
import {
  extractReelsHashtags,
  createReelsPostShareUrl,
  createReelsProfileShareUrl,
  getReelsFeedEndAction,
  getStoryExpiry,
  isReelsFeedAtEnd,
  mediaFileExtension,
  mediaKindForFile,
  normalizeReelsUsername,
  shuffleReelsCycle,
  MAX_REEL_VIDEO_BYTES,
} from "@/lib/reelsRules";

const MEDIA_BUCKET = "ssc-social-media";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_MESSAGE_ATTACHMENT_BYTES = 25 * 1024 * 1024;
const STORY_REACTIONS = ["❤️", "🔥", "👏", "😂"] as const;

type ProfileRow = Database["public"]["Tables"]["reels_profiles"]["Row"];
type VideoRow = Database["public"]["Tables"]["reels_videos"]["Row"];
type MusicOption = { id: string; title: string; artist: string; sourceUrl: string };
type StoryRow = Database["public"]["Tables"]["reels_stories"]["Row"];
type ConversationRow = Database["public"]["Tables"]["reels_conversations"]["Row"];
type MessageRow = Database["public"]["Tables"]["reels_messages"]["Row"];
type NotificationRow = Database["public"]["Tables"]["reels_notifications"]["Row"];
type TabKey = "reels" | "friends" | "inbox" | "profile";
type VideoItem = VideoRow & { signedUrl: string | null; thumbnailUrl: string | null; creator: ProfileRow | null; avatarUrl: string | null; musicTrack: MusicOption | null; likeCount: number; commentCount: number; liked: boolean; saved: boolean; following: boolean };
type StoryItem = StoryRow & { signedUrl: string | null; creator: ProfileRow | null; avatarUrl: string | null };
type MessageItem = MessageRow & { signedUrl: string | null };
type SearchProfile = ProfileRow & { avatarUrl: string | null; followed: boolean };

const validTabs: TabKey[] = ["reels", "friends", "inbox", "profile"];

const extensionFor = (file: File, fallback: string) => mediaFileExtension(file.name, fallback);

const Avatar = ({ src, name, size = "md" }: { src: string | null | undefined; name: string; size?: "sm" | "md" | "lg" }) => {
  const dimensions = size === "lg" ? "h-16 w-16" : size === "sm" ? "h-9 w-9" : "h-11 w-11";
  return src ? (
    <img src={src} alt={name} className={`${dimensions} shrink-0 rounded-full border border-border object-cover`} />
  ) : (
    <span className={`${dimensions} grid shrink-0 place-items-center rounded-full border border-border bg-muted text-sm font-bold text-primary`} aria-label={name}>
      {name.trim().slice(0, 1).toLocaleUpperCase() || <UserRound className="h-4 w-4" />}
    </span>
  );
};

const FeedVideo = ({ src, poster, label, onFirstPlay }: { src: string; poster?: string; label: string; onFirstPlay: () => void }) => {
  const ref = useRef<HTMLVideoElement>(null);
  const counted = useRef(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        void node.play().catch(() => { node.muted = true; void node.play().catch(() => undefined); });
        if (!counted.current) { counted.current = true; onFirstPlay(); }
      } else node.pause();
    }, { threshold: 0.65 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [onFirstPlay]);
  return <video ref={ref} src={src} poster={poster} loop playsInline preload="metadata" onClick={(event) => { const v = event.currentTarget; if (v.paused) void v.play(); else v.pause(); }} className="h-full w-full object-cover" aria-label={label} />;
};

const FeedImage = ({ src, label, onFirstView }: { src: string; label: string; onFirstView: () => void }) => {
  const ref = useRef<HTMLImageElement>(null);
  const counted = useRef(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !counted.current) {
        counted.current = true;
        onFirstView();
      }
    }, { threshold: 0.65 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [onFirstView]);
  return <img ref={ref} src={src} alt={label} className="h-full w-full bg-background object-contain" />;
};

const SscReelsPage = () => {
  const signedUrlFor = useSocialMediaUrls();
  const { user, isGuest } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedTab = searchParams.get("tab") === "stories" ? "friends" : searchParams.get("tab");
  const tab: TabKey = validTabs.includes(requestedTab as TabKey) ? requestedTab as TabKey : "reels";
  const requestedVideoId = searchParams.get("video");
  const requestedProfileHandle = searchParams.get("user");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [sharedProfile, setSharedProfile] = useState<ProfileRow | null>(null);
  const [creatorProfiles, setCreatorProfiles] = useState<Record<string, ProfileRow>>({});
  const [avatarUrls, setAvatarUrls] = useState<Record<string, string | null>>({});
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [hasMoreVideos, setHasMoreVideos] = useState(false);
  const [loadingMoreVideos, setLoadingMoreVideos] = useState(false);
  const [musicOptions, setMusicOptions] = useState<MusicOption[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [blockedByIds, setBlockedByIds] = useState<string[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileUsername, setProfileUsername] = useState("");
  const [profileBatch, setProfileBatch] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [videoDialogOpen, setVideoDialogOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [trimBusy, setTrimBusy] = useState(false);
  const [postMediaType, setPostMediaType] = useState<"video" | "image">("video");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [musicSongId, setMusicSongId] = useState("");
  const [videoPrivacy, setVideoPrivacy] = useState<"public" | "followers" | "private">("public");
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyPreview, setStoryPreview] = useState<string | null>(null);
  const [storyPrivacy, setStoryPrivacy] = useState<"public" | "followers">("public");
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [storyViewers, setStoryViewers] = useState<string[]>([]);
  const [storyReaction, setStoryReaction] = useState<string | null>(null);
  const [commentVideo, setCommentVideo] = useState<VideoItem | null>(null);
  const [comments, setComments] = useState<Array<Database["public"]["Tables"]["reels_comments"]["Row"]>>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoadError, setCommentsLoadError] = useState(false);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [pendingLikeIds, setPendingLikeIds] = useState<Set<string>>(new Set());
  const [feedLoadError, setFeedLoadError] = useState(false);
  const [requestedPostUnavailable, setRequestedPostUnavailable] = useState(false);
  const [likesUnavailable, setLikesUnavailable] = useState(false);
  const [commentsCountUnavailable, setCommentsCountUnavailable] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [reportVideo, setReportVideo] = useState<VideoItem | null>(null);
  const [reportProfile, setReportProfile] = useState<ProfileRow | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [profileBioDraft, setProfileBioDraft] = useState("");
  const [profileNameDraft, setProfileNameDraft] = useState("");
  const [profileBatchDraft, setProfileBatchDraft] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageFile, setMessageFile] = useState<File | null>(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationActors, setNotificationActors] = useState<Record<string, ProfileRow>>({});
  const [storyViewerCount, setStoryViewerCount] = useState(0);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const storyInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);
  const viewedThisSessionRef = useRef(new Set<string>());
  const reelsFeedRef = useRef<HTMLDivElement>(null);
  const reelsCycleTransitionRef = useRef(false);
  const [cycleOrder, setCycleOrder] = useState<string[] | null>(null);
  const displayedVideosRef = useRef<VideoItem[]>([]);
  const videoOffsetRef = useRef(0);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null);
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  useEffect(() => {
    if (!videoFile) {
      setVideoPreview(null);
      return;
    }
    const url = URL.createObjectURL(videoFile);
    setVideoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!thumbnailFile) {
      setThumbnailPreview(null);
      return;
    }
    const url = URL.createObjectURL(thumbnailFile);
    setThumbnailPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnailFile]);

  useEffect(() => {
    if (!storyFile) {
      setStoryPreview(null);
      return;
    }
    const url = URL.createObjectURL(storyFile);
    setStoryPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [storyFile]);

  const loadWorkspace = useCallback(async () => {
    videoOffsetRef.current = 0;
    setHasMoreVideos(false);
    setLoadingMoreVideos(false);
    if (!user?.id) {
      setProfile(null);
      setSharedProfile(null);
      setVideos([]);
      setMusicOptions([]);
      setStories([]);
      setConversations([]);
      setMessages([]);
      setFeedLoadError(false);
      setRequestedPostUnavailable(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFeedLoadError(false);
    const [reelsProfileResult, masterProfileResult, sharedProfileResult] = await Promise.all([
      supabase.from("reels_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("profiles").select("full_name, ssc_batch, avatar_url").eq("user_id", user.id).maybeSingle(),
      requestedProfileHandle
        ? supabase.from("reels_profiles").select("*").eq("handle", requestedProfileHandle).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
    const myProfile = reelsProfileResult.data ?? null;
    const shared = sharedProfileResult.data ?? null;
    setProfile(myProfile);
    setSharedProfile(shared);
    setProfileName(myProfile?.full_name ?? masterProfileResult.data?.full_name ?? String(user.user_metadata?.full_name ?? ""));
    setProfileBatch(myProfile?.ssc_batch ?? masterProfileResult.data?.ssc_batch ?? "");

    if (!myProfile && !shared) {
      setVideos([]);
      setHasMoreVideos(false);
      setMusicOptions([]);
      setStories([]);
      setConversations([]);
      setMessages([]);
      setLoading(false);
      return;
    }

    const [videoResult, storyResult, conversationResult, followingResult, blockedResult, followerCountResult, followingCountResult, notificationResult, musicSongResult, musicSingerResult, requestedVideoResult] = await Promise.all([
      supabase.from("reels_videos").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("reels_stories").select("*").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(100),
      supabase.from("reels_conversations").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("reels_followers").select("followed_id").eq("follower_id", user.id),
      supabase.from("reels_blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`),
      supabase.from("reels_followers").select("id", { count: "exact", head: true }).eq("followed_id", user.id),
      supabase.from("reels_followers").select("id", { count: "exact", head: true }).eq("follower_id", user.id),
      supabase.from("reels_notifications").select("*").order("created_at", { ascending: false }).limit(40),
      supabase.from("music_songs").select("id, title, singer_id, source_url").eq("is_active", true),
      supabase.from("music_singers").select("id, name"),
      requestedVideoId
        ? supabase.from("reels_videos").select("*").eq("id", requestedVideoId).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
    const videoRows = [...(videoResult.data ?? [])];
    videoOffsetRef.current = videoRows.length;
    setHasMoreVideos(!videoResult.error && videoRows.length === 50);
    if (requestedVideoResult.data && !videoRows.some((row) => row.id === requestedVideoResult.data?.id)) {
      videoRows.unshift(requestedVideoResult.data);
    }
    setFeedLoadError(Boolean(videoResult.error && videoRows.length === 0));
    setRequestedPostUnavailable(Boolean(requestedVideoId && !requestedVideoResult.data));
    const storyRows = storyResult.data ?? [];
    const conversationRows = conversationResult.data ?? [];
    const videoIds = videoRows.map((row) => row.id);
    const conversationIds = conversationRows.map((row) => row.id);
    const [likesResult, commentsResult, savedResult, messageResult] = await Promise.all([
      videoIds.length ? supabase.from("reels_likes").select("video_id, user_id").in("video_id", videoIds) : Promise.resolve({ data: [], error: null }),
      videoIds.length ? supabase.from("reels_comments").select("id, video_id, user_id, body, created_at").in("video_id", videoIds) : Promise.resolve({ data: [], error: null }),
      supabase.from("reels_saved_videos").select("video_id").eq("user_id", user.id),
      conversationIds.length ? supabase.from("reels_messages").select("*").in("conversation_id", conversationIds).order("created_at", { ascending: true }).limit(500) : Promise.resolve({ data: [], error: null }),
    ]);
    setLikesUnavailable(Boolean(likesResult.error));
    setCommentsCountUnavailable(Boolean(commentsResult.error));
    const messageRows = (messageResult.data ?? []) as MessageRow[];
    const participantIds = conversationRows.map((conversation) => conversation.participant_a === user.id ? conversation.participant_b : conversation.participant_a);
    const profileIds = [...new Set([user.id, ...(shared ? [shared.user_id] : []), ...videoRows.map((row) => row.user_id), ...storyRows.map((row) => row.user_id), ...participantIds, ...(notificationResult.data ?? []).map((row) => row.actor_id)])];
    const creatorResult = await supabase.from("reels_profiles").select("*").in("user_id", profileIds);
    const creators = creatorResult.data ?? [];
    const creatorsById = Object.fromEntries(creators.map((creator) => [creator.user_id, creator]));
    const [videoUrls, thumbnailUrls, storyUrls, avatarEntries, messageUrls] = await Promise.all([
      Promise.all(videoRows.map((row) => signedUrlFor(row.storage_path))),
      Promise.all(videoRows.map((row) => signedUrlFor(row.thumbnail_path))),
      Promise.all(storyRows.map((row) => signedUrlFor(row.storage_path))),
      Promise.all(creators.map(async (creator) => [creator.user_id, await signedUrlFor(creator.avatar_path)] as const)),
      Promise.all(messageRows.map((row) => signedUrlFor(row.attachment_path))),
    ]);
    const following = (followingResult.data ?? []).map((row) => row.followed_id);
    const likes = (likesResult.data ?? []) as Array<{ video_id: string; user_id: string }>;
    const commentRows = (commentsResult.data ?? []) as Array<{ id: string; video_id: string; user_id: string; body: string; created_at: string }>;
    const savedIds = (savedResult.data ?? []).map((row) => row.video_id);
    const musicSingerNames = new Map((musicSingerResult.data ?? []).map((singer) => [singer.id, singer.name]));
    const availableMusic = (musicSongResult.data ?? []).map((song) => ({ id: song.id, title: song.title, artist: musicSingerNames.get(song.singer_id) ?? "SSC Music", sourceUrl: song.source_url }));
    const musicById = new Map(availableMusic.map((song) => [song.id, song]));

    setCreatorProfiles(creatorsById);
    setMusicOptions(availableMusic);
    setAvatarUrls(Object.fromEntries(avatarEntries));
    setFollowingIds(following);
    setBlockedIds((blockedResult.data ?? []).filter((row) => row.blocker_id === user.id).map((row) => row.blocked_id));
    setBlockedByIds((blockedResult.data ?? []).filter((row) => row.blocked_id === user.id).map((row) => row.blocker_id));
    setFollowerCount(followerCountResult.count ?? 0);
    setFollowingCount(followingCountResult.count ?? 0);
    setNotifications(notificationResult.data ?? []);
    setNotificationActors(creatorsById);
    setVideos(videoRows.map((row, index) => ({
      ...row,
      signedUrl: videoUrls[index] ?? null,
      thumbnailUrl: thumbnailUrls[index] ?? null,
      creator: creatorsById[row.user_id] ?? null,
      avatarUrl: avatarEntries.find(([id]) => id === row.user_id)?.[1] ?? null,
      musicTrack: row.music_song_id ? musicById.get(row.music_song_id) ?? null : null,
      likeCount: likes.filter((like) => like.video_id === row.id).length,
      commentCount: commentRows.filter((comment) => comment.video_id === row.id).length,
      liked: likes.some((like) => like.video_id === row.id && like.user_id === user.id),
      saved: savedIds.includes(row.id),
      following: following.includes(row.user_id),
    })));
    setStories(storyRows.map((row, index) => ({
      ...row,
      signedUrl: storyUrls[index] ?? null,
      creator: creatorsById[row.user_id] ?? null,
      avatarUrl: avatarEntries.find(([id]) => id === row.user_id)?.[1] ?? null,
    })));
    setConversations(conversationRows);
    setMessages(messageRows.map((row, index) => ({ ...row, signedUrl: messageUrls[index] ?? null })));
    setLoading(false);
  }, [requestedProfileHandle, requestedVideoId, user]);

  useEffect(() => { void loadWorkspace(); }, [loadWorkspace]);

  const changeTab = (next: TabKey) => {
    setSearchParams(next === "reels" ? {} : { tab: next }, { replace: true });
  };

  const displayedVideos = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    const filtered = videos.filter((video) => !term || `${video.caption} ${video.creator?.full_name ?? ""} ${video.creator?.handle ?? ""} ${video.hashtags.join(" ")}`.toLocaleLowerCase().includes(term));
    const requestedIndex = requestedVideoId ? filtered.findIndex((video) => video.id === requestedVideoId) : -1;
    const ordered = requestedIndex <= 0 ? filtered : [filtered[requestedIndex], ...filtered.slice(0, requestedIndex), ...filtered.slice(requestedIndex + 1)];
    if (!cycleOrder) return ordered;
    const rank = new Map(cycleOrder.map((id, index) => [id, index]));
    return [...ordered].sort((a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER));
  }, [cycleOrder, requestedVideoId, search, videos]);
  displayedVideosRef.current = displayedVideos;

  // After every available Reel was seen, reuse the same records in a fresh random order.
  const restartFeedFromBeginning = useCallback(() => {
    const feed = reelsFeedRef.current;
    if (!feed || reelsCycleTransitionRef.current) return;
    reelsCycleTransitionRef.current = true;
    const current = displayedVideosRef.current;
    setCycleOrder(shuffleReelsCycle(current.map((video) => video.id), current[current.length - 1]?.id ?? null));
    window.requestAnimationFrame(() => {
      reelsFeedRef.current?.scrollTo({ top: 0, behavior: "auto" });
      window.setTimeout(() => { reelsCycleTransitionRef.current = false; }, 600);
    });
  }, []);

  const loadMoreVideos = useCallback(async () => {
    if (!user?.id || !hasMoreVideos || loadingMoreVideos) return;
    setLoadingMoreVideos(true);
    try {
      const offset = videoOffsetRef.current;
      const { data, error } = await supabase.from("reels_videos").select("*")
        .order("created_at", { ascending: false }).range(offset, offset + 49);
      if (error) throw error;
      const rows = data ?? [];
      videoOffsetRef.current = offset + rows.length;
      setHasMoreVideos(rows.length === 50);
      const knownIds = new Set(videos.map((video) => video.id));
      const newRows = rows.filter((row) => !knownIds.has(row.id));
      if (rows.length === 0) {
        setHasMoreVideos(false);
        if (displayedVideos.length > 1) restartFeedFromBeginning();
        return;
      }
      if (!newRows.length) return;

      const videoIds = newRows.map((row) => row.id);
      const profileIds = [...new Set([user.id, ...newRows.map((row) => row.user_id)])];
      const [likeResult, commentResult, savedResult, creatorResult] = await Promise.all([
        supabase.from("reels_likes").select("video_id,user_id").in("video_id", videoIds),
        supabase.from("reels_comments").select("video_id").in("video_id", videoIds),
        supabase.from("reels_saved_videos").select("video_id").eq("user_id", user.id).in("video_id", videoIds),
        supabase.from("reels_profiles").select("*").in("user_id", profileIds),
      ]);
      const creators = creatorResult.data ?? [];
      const creatorsById = Object.fromEntries(creators.map((creator) => [creator.user_id, creator]));
      const [videoUrls, thumbnailUrls, avatarEntries] = await Promise.all([
        Promise.all(newRows.map((row) => signedUrlFor(row.storage_path))),
        Promise.all(newRows.map((row) => signedUrlFor(row.thumbnail_path))),
        Promise.all(creators.map(async (creator) => [creator.user_id, await signedUrlFor(creator.avatar_path)] as const)),
      ]);
      const likes = (likeResult.data ?? []) as Array<{ video_id: string; user_id: string }>;
      const comments = (commentResult.data ?? []) as Array<{ video_id: string }>;
      const savedIds = (savedResult.data ?? []).map((row) => row.video_id);
      const avatarMap = Object.fromEntries(avatarEntries);
      const musicById = new Map(musicOptions.map((track) => [track.id, track]));
      setLikesUnavailable(Boolean(likeResult.error));
      setCommentsCountUnavailable(Boolean(commentResult.error));
      setCreatorProfiles((current) => ({ ...current, ...creatorsById }));
      setAvatarUrls((current) => ({ ...current, ...avatarMap }));
      const newVideos = newRows.map((row, index) => ({
        ...row,
        signedUrl: videoUrls[index] ?? null,
        thumbnailUrl: thumbnailUrls[index] ?? null,
        creator: creatorsById[row.user_id] ?? null,
        avatarUrl: avatarMap[row.user_id] ?? null,
        musicTrack: row.music_song_id ? musicById.get(row.music_song_id) ?? null : null,
        likeCount: likes.filter((like) => like.video_id === row.id).length,
        commentCount: comments.filter((comment) => comment.video_id === row.id).length,
        liked: likes.some((like) => like.video_id === row.id && like.user_id === user.id),
        saved: savedIds.includes(row.id),
        following: followingIds.includes(row.user_id),
      }));
      setVideos((current) => {
        const currentIds = new Set(current.map((video) => video.id));
        return [...current, ...newVideos.filter((video) => !currentIds.has(video.id))];
      });
    } catch {
      toast.error("আরও Reel আনা যায়নি; আবার চেষ্টা করো।");
    } finally {
      setLoadingMoreVideos(false);
    }
  }, [displayedVideos.length, followingIds, hasMoreVideos, loadingMoreVideos, musicOptions, restartFeedFromBeginning, signedUrlFor, user?.id, videos]);

  const handleReelsFeedScroll = () => {
    const feed = reelsFeedRef.current;
    if (!feed || reelsCycleTransitionRef.current) return;
    const action = getReelsFeedEndAction(
      isReelsFeedAtEnd(feed.scrollTop, feed.clientHeight, feed.scrollHeight),
      hasMoreVideos,
      loadingMoreVideos,
      displayedVideos.length,
    );
    if (action === "load-more") void loadMoreVideos();
    if (action === "restart") restartFeedFromBeginning();
  };

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    videos.forEach((video) => video.hashtags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1)));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([tag]) => tag);
  }, [videos]);

  const unreadNotifications = notifications.filter((notification) => !notification.read_at).length;
  const incomingRequestCount = conversations.filter((conversation) => conversation.request_status === "pending" && conversation.created_by !== user?.id).length;
  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId) ?? null;
  const activeConversationPartnerId = activeConversation && user
    ? activeConversation.participant_a === user.id ? activeConversation.participant_b : activeConversation.participant_a
    : null;
  const activeConversationPartner = activeConversationPartnerId ? creatorProfiles[activeConversationPartnerId] : null;
  const activeMessages = messages.filter((message) => message.conversation_id === activeConversationId);
  const activeConversationBlocked = Boolean(activeConversationPartnerId && (blockedIds.includes(activeConversationPartnerId) || blockedByIds.includes(activeConversationPartnerId)));
  const incomingMessageRequest = Boolean(activeConversation && user && activeConversation.request_status === "pending" && activeConversation.created_by !== user.id);
  const outgoingMessageRequest = Boolean(activeConversation && user && activeConversation.request_status === "pending" && activeConversation.created_by === user.id);

  const chooseAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("প্রোফাইল ছবির জন্য একটি ছবি বেছে নাও");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("ছবিটি ৮ MB-এর মধ্যে হতে হবে");
      return;
    }
    setAvatarFile(file);
  };

  const uploadAvatar = async (file: File, userId: string): Promise<string | null> => {
    const path = `${userId}/profile/${crypto.randomUUID()}.${extensionFor(file, "jpg")}`;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return path;
  };

  const createProfile = async (event: FormEvent) => {
    event.preventDefault();
    const username = normalizeReelsUsername(profileUsername);
    if (!user?.id || !profileName.trim() || !username || !profileBatch.trim() || !avatarFile) {
      toast.error("নাম, ৩–৩০ অক্ষরের User Name, Batch এবং একটি Profile ছবি দাও");
      return;
    }
    setSaving(true);
    let uploadedPath: string | null = null;
    try {
      const { data: existingHandle, error: lookupError } = await supabase.from("reels_profiles").select("user_id").eq("handle", username).maybeSingle();
      if (lookupError) throw lookupError;
      if (existingHandle && existingHandle.user_id !== user.id) {
        toast.error("এই User Name আগে থেকেই নেওয়া হয়েছে");
        setSaving(false);
        return;
      }
      uploadedPath = await uploadAvatar(avatarFile, user.id);
      const { error } = await supabase.from("reels_profiles").upsert({
        user_id: user.id,
        handle: username,
        full_name: profileName.trim(),
        ssc_batch: profileBatch.trim(),
        avatar_path: uploadedPath,
      }, { onConflict: "user_id" });
      if (error) throw error;
      await supabase.from("profiles").update({ full_name: profileName.trim(), ssc_batch: profileBatch.trim() }).eq("user_id", user.id);
      setAvatarFile(null);
      toast.success("SSC Reels ID তৈরি হয়েছে");
      await loadWorkspace();
    } catch {
      if (uploadedPath) await supabase.storage.from(MEDIA_BUCKET).remove([uploadedPath]);
      toast.error("ID তৈরি হয়নি—Handle বা ছবির তথ্য আবার যাচাই করো");
    } finally {
      setSaving(false);
    }
  };

  const chooseVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (mediaKindForFile(file) !== "video" || !["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
      toast.error("MP4, WebM বা QuickTime ভিডিও বেছে নাও");
      return;
    }
    if (file.size > MAX_REEL_VIDEO_BYTES) {
      toast.error("ভিডিওটি ১০০ MB-এর মধ্যে হতে হবে");
      return;
    }
    setVideoFile(file);
    setTrimStart(0);
    setTrimEnd(0);
    setImageFile(null);
  };

  const exportTrimmedVideo = async () => {
    if (!videoFile) return;
    setTrimBusy(true);
    let sourceUrl: string | null = null;
    try {
      const video = document.createElement("video");
      sourceUrl = URL.createObjectURL(videoFile);
      video.src = sourceUrl;
      video.preload = "auto";
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("ভিডিওটি পড়া যায়নি"));
      });
      const duration = video.duration;
      const start = Math.max(0, Math.min(trimStart, duration));
      const end = trimEnd > start ? Math.min(trimEnd, duration) : duration;
      if (!Number.isFinite(duration) || end - start < 0.5) throw new Error("কমপক্ষে ০.৫ সেকেন্ডের অংশ বেছে নাও");
      const capture = video as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream };
      const stream = capture.captureStream?.() ?? capture.mozCaptureStream?.();
      if (!stream || typeof MediaRecorder === "undefined") throw new Error("এই Browser-এ ভিডিও Trim Export সমর্থিত নয়");
      const mimeType = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("এই Browser-এ ভিডিও Export ফরম্যাট পাওয়া যায়নি");
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      const stopped = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
        recorder.onerror = () => reject(new Error("ভিডিও Export ব্যর্থ হয়েছে"));
      });
      const seeked = new Promise<void>((resolve) => { video.onseeked = () => resolve(); });
      video.currentTime = start;
      if (Math.abs(video.currentTime - start) < 0.01 && video.readyState >= 2) {
        await Promise.race([seeked, new Promise<void>((resolve) => setTimeout(resolve, 250))]);
      } else {
        await seeked;
      }
      recorder.start(200);
      await video.play();
      await new Promise<void>((resolve) => {
        video.ontimeupdate = () => { if (video.currentTime >= end) { video.pause(); if (recorder.state !== "inactive") recorder.stop(); resolve(); } };
        video.onended = () => { if (recorder.state !== "inactive") recorder.stop(); resolve(); };
      });
      const blob = await stopped;
      if (!blob.size) throw new Error("খালি ভিডিও Export হয়েছে");
      const edited = new File([blob], videoFile.name.replace(/\.[^.]+$/, "") + "-edited.webm", { type: mimeType });
      setVideoFile(edited);
      setTrimStart(0);
      setTrimEnd(0);
      toast.success("Trim করা ভিডিও প্রস্তুত; এখন Publish করতে পারো");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ভিডিও Edit করা যায়নি");
    } finally {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      setTrimBusy(false);
    }
  };

  const chooseImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("JPEG, PNG, WebP বা GIF ছবি বেছে নাও");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("ছবিটি ৮ MB-এর মধ্যে হতে হবে");
      return;
    }
    setImageFile(file);
    setVideoFile(null);
    setThumbnailFile(null);
  };

  const chooseThumbnail = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_IMAGE_BYTES) {
      toast.error("Thumbnail-টি ৮ MB-এর মধ্যে থাকা ছবি হতে হবে");
      return;
    }
    setThumbnailFile(file);
  };

  const publishPost = async () => {
    const postFile = postMediaType === "image" ? imageFile : videoFile;
    if (!user?.id || !postFile) return;
    setSaving(true);
    const path = `${user.id}/${postMediaType === "image" ? "images" : "videos"}/${crypto.randomUUID()}.${extensionFor(postFile, postMediaType === "image" ? "jpg" : "mp4")}`;
    let uploadedPath: string | null = null;
    let thumbnailPath: string | null = null;
    try {
      const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, postFile, { contentType: postFile.type, upsert: false });
      if (uploadError) throw uploadError;
      uploadedPath = path;
      if (postMediaType === "video" && thumbnailFile) {
        thumbnailPath = `${user.id}/thumbnails/${crypto.randomUUID()}.${extensionFor(thumbnailFile, "jpg")}`;
        const { error: thumbnailUploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(thumbnailPath, thumbnailFile, { contentType: thumbnailFile.type, upsert: false });
        if (thumbnailUploadError) throw thumbnailUploadError;
      }
      const { error } = await supabase.from("reels_videos").insert({
        user_id: user.id,
        storage_path: path,
        thumbnail_path: thumbnailPath,
        media_type: postMediaType,
        caption: caption.trim(),
        hashtags: extractReelsHashtags(caption),
        music_song_id: musicSongId || null,
        privacy: videoPrivacy,
        status: "published",
      });
      if (error) throw error;
      setVideoDialogOpen(false);
      setVideoFile(null);
      setImageFile(null);
      setThumbnailFile(null);
      setCaption("");
      setMusicSongId("");
      setVideoPrivacy("public");
      toast.success(postMediaType === "image" ? "Photo Post প্রকাশিত হয়েছে" : "Reel প্রকাশিত হয়েছে");
      await loadWorkspace();
    } catch {
      const cleanupPaths = [uploadedPath, thumbnailPath].filter((value): value is string => Boolean(value));
      if (cleanupPaths.length) await supabase.storage.from(MEDIA_BUCKET).remove(cleanupPaths);
      toast.error(postMediaType === "image" ? "Photo Post সংরক্ষণ হয়নি" : "ভিডিও প্রকাশিত হয়নি");
    } finally {
      setSaving(false);
    }
  };

  const chooseStory = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    if (!mediaKindForFile(file)) {
      toast.error("Story-তে ছবি বা ভিডিও বেছে নাও");
      return;
    }
    if (file.size > MAX_REEL_VIDEO_BYTES) {
      toast.error("ফাইলটি ১০০ MB-এর মধ্যে হতে হবে");
      return;
    }
    setStoryFile(file);
  };

  const publishStory = async () => {
    if (!user?.id || !storyFile) return;
    const mediaType = mediaKindForFile(storyFile);
    if (!mediaType) return;
    setSaving(true);
    const path = `${user.id}/stories/${crypto.randomUUID()}.${extensionFor(storyFile, mediaType === "image" ? "jpg" : "mp4")}`;
    const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, storyFile, { contentType: storyFile.type, upsert: false });
    if (uploadError) {
      toast.error("Story আপলোড হয়নি");
      setSaving(false);
      return;
    }
    const { error } = await supabase.from("reels_stories").insert({
      user_id: user.id,
      storage_path: path,
      media_type: mediaType,
      privacy: storyPrivacy,
      expires_at: getStoryExpiry(),
    });
    if (error) {
      await supabase.storage.from(MEDIA_BUCKET).remove([path]);
      toast.error("Story সংরক্ষণ হয়নি");
      setSaving(false);
      return;
    }
    setStoryFile(null);
    setStoryPrivacy("public");
    toast.success("Story ২৪ ঘণ্টার জন্য প্রকাশিত হয়েছে");
    await loadWorkspace();
    setSaving(false);
  };

  const toggleLike = async (video: VideoItem) => {
    if (!user?.id || pendingLikeIds.has(video.id)) return;
    setPendingLikeIds((current) => new Set(current).add(video.id));
    try {
      const { error } = video.liked
        ? await supabase.from("reels_likes").delete().eq("video_id", video.id).eq("user_id", user.id)
        : await supabase.from("reels_likes").insert({ video_id: video.id, user_id: user.id });
      if (error) {
        toast.error("Like আপডেট হয়নি—আবার চেষ্টা করো");
        if (error.code === "23505") void loadWorkspace();
        return;
      }
      setVideos((current) => current.map((item) => item.id === video.id
        ? { ...item, liked: !video.liked, likeCount: Math.max(0, item.likeCount + (video.liked ? -1 : 1)) }
        : item));
    } catch {
      toast.error("Like আপডেট হয়নি—সংযোগ দেখে আবার চেষ্টা করো");
    } finally {
      setPendingLikeIds((current) => {
        const next = new Set(current);
        next.delete(video.id);
        return next;
      });
    }
  };

  const toggleSave = async (video: VideoItem) => {
    if (!user?.id) return;
    const { error } = video.saved
      ? await supabase.from("reels_saved_videos").delete().eq("video_id", video.id).eq("user_id", user.id)
      : await supabase.from("reels_saved_videos").insert({ video_id: video.id, user_id: user.id });
    if (error) {
      toast.error("Saved ভিডিও আপডেট হয়নি");
      return;
    }
    setVideos((current) => current.map((item) => item.id === video.id ? { ...item, saved: !item.saved } : item));
  };

  const registerVideoView = async (videoId: string) => {
    if (!user?.id || viewedThisSessionRef.current.has(videoId)) return;
    viewedThisSessionRef.current.add(videoId);
    const { error } = await supabase.from("reels_video_views").insert({ video_id: videoId, viewer_id: user.id });
    if (error?.code === "23505") return;
    if (error) {
      viewedThisSessionRef.current.delete(videoId);
      return;
    }
    setVideos((current) => current.map((item) => item.id === videoId ? { ...item, view_count: item.view_count + 1 } : item));
  };

  const toggleFollow = async (targetId: string, currentlyFollowing: boolean) => {
    if (!user?.id || targetId === user.id) return;
    const { error } = currentlyFollowing
      ? await supabase.from("reels_followers").delete().eq("follower_id", user.id).eq("followed_id", targetId)
      : await supabase.from("reels_followers").insert({ follower_id: user.id, followed_id: targetId });
    if (error) {
      toast.error("Follow আপডেট হয়নি");
      return;
    }
    setFollowingIds((current) => currentlyFollowing ? current.filter((id) => id !== targetId) : [...current, targetId]);
    setVideos((current) => current.map((item) => item.user_id === targetId ? { ...item, following: !currentlyFollowing } : item));
    if (targetId === profile?.user_id) setFollowerCount((count) => count + (currentlyFollowing ? -1 : 1));
  };

  const openComments = async (video: VideoItem) => {
    setCommentVideo(video);
    setComments([]);
    setCommentsLoading(true);
    setCommentsLoadError(false);
    try {
      const { data, error } = await supabase.from("reels_comments").select("*").eq("video_id", video.id).order("created_at", { ascending: true }).limit(100);
      if (error) {
        setCommentsLoadError(true);
        toast.error("মন্তব্য আনা যায়নি—আবার চেষ্টা করো");
        return;
      }
      setComments(data ?? []);
    } catch {
      setCommentsLoadError(true);
      toast.error("মন্তব্য আনা যায়নি—আবার চেষ্টা করো");
    } finally {
      setCommentsLoading(false);
    }
  };

  const addComment = async () => {
    if (!user?.id || !commentVideo || !commentDraft.trim() || commentSubmitting) return;
    const body = commentDraft.trim();
    setCommentSubmitting(true);
    try {
      const { data, error } = await supabase.from("reels_comments").insert({ video_id: commentVideo.id, user_id: user.id, body }).select("*").single();
      if (error || !data) {
        toast.error("মন্তব্য পাঠানো যায়নি—আবার চেষ্টা করো");
        return;
      }
      setComments((current) => [...current, data]);
      setVideos((current) => current.map((item) => item.id === commentVideo.id ? { ...item, commentCount: item.commentCount + 1 } : item));
      setCommentDraft("");
    } catch {
      toast.error("মন্তব্য পাঠানো যায়নি—সংযোগ দেখে আবার চেষ্টা করো");
    } finally {
      setCommentSubmitting(false);
    }
  };

  const beginConversation = async (targetId: string) => {
    if (!user?.id || !profile || targetId === user.id) {
      if (user?.id && !profile) toast.error("Inbox ব্যবহার করতে আগে SSC Reels ID তৈরি করো");
      return null;
    }
    if (blockedIds.includes(targetId) || blockedByIds.includes(targetId)) {
      toast.error("এই account-এর সঙ্গে message করা যাচ্ছে না");
      return null;
    }
    const [participantA, participantB] = user.id < targetId ? [user.id, targetId] : [targetId, user.id];
    let { data: conversation, error } = await supabase.from("reels_conversations").select("*").eq("participant_a", participantA).eq("participant_b", participantB).maybeSingle();
    if (error) {
      toast.error("Inbox খোলা যায়নি");
      return null;
    }
    if (!conversation) {
      const result = await supabase.from("reels_conversations").insert({ participant_a: participantA, participant_b: participantB, created_by: user.id, request_status: "pending" }).select("*").single();
      conversation = result.data;
      error = result.error;
    }
    if (error || !conversation) {
      toast.error("Conversation শুরু হয়নি");
      return null;
    }
    setConversations((current) => current.some((item) => item.id === conversation.id) ? current : [conversation, ...current]);
    setActiveConversationId(conversation.id);
    changeTab("inbox");
    await loadWorkspace();
    return conversation.id;
  };

  const updateMessageRequest = async (conversationId: string, status: "accepted" | "declined") => {
    const { error } = await supabase.from("reels_conversations").update({ request_status: status }).eq("id", conversationId);
    if (error) {
      toast.error("Message request আপডেট হয়নি");
      return;
    }
    setConversations((current) => current.map((item) => item.id === conversationId ? { ...item, request_status: status } : item));
    if (status === "declined") setActiveConversationId(null);
    toast.success(status === "accepted" ? "Message request গ্রহণ করা হয়েছে" : "Message request প্রত্যাখ্যান করা হয়েছে");
    await loadWorkspace();
  };

  const toggleBlock = async (targetId: string) => {
    if (!user?.id || targetId === user.id || blockedByIds.includes(targetId)) return;
    const alreadyBlocked = blockedIds.includes(targetId);
    const result = alreadyBlocked
      ? await supabase.from("reels_blocks").delete().eq("blocker_id", user.id).eq("blocked_id", targetId)
      : await supabase.from("reels_blocks").insert({ blocker_id: user.id, blocked_id: targetId });
    if (result.error) {
      toast.error(alreadyBlocked ? "Block সরানো যায়নি" : "Account block করা যায়নি");
      return;
    }
    setBlockedIds((current) => alreadyBlocked ? current.filter((id) => id !== targetId) : [...current, targetId]);
    if (!alreadyBlocked && activeConversationPartnerId === targetId) setActiveConversationId(null);
    toast.success(alreadyBlocked ? "Block সরানো হয়েছে" : "Account block করা হয়েছে");
    await loadWorkspace();
  };

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!user?.id || !activeConversationId || (!messageDraft.trim() && !messageFile)) return;
    if (activeConversationBlocked) {
      toast.error("এই conversation-এ message করা যাচ্ছে না");
      return;
    }
    if (messageFile && (!mediaKindForFile(messageFile) || messageFile.size > MAX_MESSAGE_ATTACHMENT_BYTES)) {
      toast.error("ছবি বা ভিডিও ২৫ MB-এর মধ্যে হতে হবে");
      return;
    }
    setSaving(true);
    let attachmentPath: string | null = null;
    let attachmentType: "image" | "video" | null = null;
    if (messageFile) {
      attachmentType = mediaKindForFile(messageFile);
      if (!attachmentType) {
        setSaving(false);
        return;
      }
      attachmentPath = `inbox/${activeConversationId}/${user.id}/${crypto.randomUUID()}.${extensionFor(messageFile, attachmentType === "image" ? "jpg" : "mp4")}`;
      const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(attachmentPath, messageFile, { contentType: messageFile.type, upsert: false });
      if (uploadError) {
        toast.error("ফাইল পাঠানো যায়নি");
        setSaving(false);
        return;
      }
    }
    const { error } = await supabase.from("reels_messages").insert({
      conversation_id: activeConversationId,
      sender_id: user.id,
      body: messageDraft.trim(),
      attachment_path: attachmentPath,
      attachment_type: attachmentType,
    });
    if (error) {
      if (attachmentPath) await supabase.storage.from(MEDIA_BUCKET).remove([attachmentPath]);
      toast.error("বার্তা পাঠানো যায়নি");
      setSaving(false);
      return;
    }
    setMessageDraft("");
    setMessageFile(null);
    await loadWorkspace();
    setSaving(false);
  };

  useEffect(() => {
    if (!activeConversationId || !user?.id) return;
    const unreadIds = messages.filter((message) => message.conversation_id === activeConversationId && message.sender_id !== user.id && !message.read_at).map((message) => message.id);
    if (unreadIds.length) {
      void supabase.from("reels_messages").update({ read_at: new Date().toISOString() }).in("id", unreadIds);
    }
  }, [activeConversationId, messages, user?.id]);

  const submitCreatorSearch = async () => {
    const term = search.trim().replace(/^@/, "");
    if (term.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const [byHandle, byName] = await Promise.all([
      supabase.from("reels_profiles").select("*").ilike("handle", `%${term}%`).limit(10),
      supabase.from("reels_profiles").select("*").ilike("full_name", `%${term}%`).limit(10),
    ]);
    const results = [...new Map([...(byHandle.data ?? []), ...(byName.data ?? [])].map((row) => [row.user_id, row])).values()];
    const enriched = await Promise.all(results.map(async (row) => ({
      ...row,
      avatarUrl: await signedUrlFor(row.avatar_path),
      followed: followingIds.includes(row.user_id),
    })));
    setSearchResults(enriched);
    setSearching(false);
  };

  const openStory = async (story: StoryItem) => {
    setActiveStory(story);
    setStoryViewers([]);
    setStoryReaction(null);
    const { error: viewError } = await supabase.from("reels_story_views").upsert({ story_id: story.id, viewer_id: user?.id ?? "" }, { onConflict: "story_id,viewer_id", ignoreDuplicates: true });
    if (viewError && story.user_id !== user?.id) toast.error("Story view সংরক্ষণ হয়নি");
    if (story.user_id === user?.id) {
      const { data: views } = await supabase.from("reels_story_views").select("viewer_id").eq("story_id", story.id);
      const viewerIds = (views ?? []).map((item) => item.viewer_id);
      setStoryViewers(viewerIds);
      if (viewerIds.length) {
        const { data: viewerProfiles } = await supabase.from("reels_profiles").select("*").in("user_id", viewerIds);
        if (viewerProfiles) setCreatorProfiles((current) => ({ ...current, ...Object.fromEntries(viewerProfiles.map((item) => [item.user_id, item])) }));
      }
      const { count } = await supabase.from("reels_story_views").select("viewer_id", { count: "exact", head: true }).eq("story_id", story.id);
      setStoryViewerCount(count ?? 0);
    }
    const { data: reactions } = await supabase.from("reels_story_reactions").select("reaction").eq("story_id", story.id).eq("user_id", user?.id ?? "").maybeSingle();
    setStoryReaction(reactions?.reaction ?? null);
  };

  const reactToStory = async (reaction: string) => {
    if (!user?.id || !activeStory) return;
    const { error } = storyReaction === reaction
      ? await supabase.from("reels_story_reactions").delete().eq("story_id", activeStory.id).eq("user_id", user.id)
      : await supabase.from("reels_story_reactions").upsert({ story_id: activeStory.id, user_id: user.id, reaction }, { onConflict: "story_id,user_id" });
    if (error) toast.error("Reaction সংরক্ষণ হয়নি");
    else setStoryReaction(storyReaction === reaction ? null : reaction);
  };

  const replyToStory = async () => {
    if (!activeStory || !user?.id) return;
    const conversationId = await beginConversation(activeStory.user_id);
    if (!conversationId) return;
    const { error } = await supabase.from("reels_messages").insert({
      conversation_id: conversationId,
      sender_id: user.id,
      body: "Story-তে উত্তর দিয়েছে 👋",
    });
    if (error) toast.error("Story-র উত্তর পাঠানো যায়নি");
    else {
      setActiveStory(null);
      toast.success("Story-র উত্তর Inbox-এ পাঠানো হয়েছে");
      await loadWorkspace();
    }
  };

  const reportCurrentContent = async () => {
    if (!user?.id || (!reportVideo && !reportProfile) || !reportReason.trim()) return;
    const { error } = await supabase.from("reels_reports").insert({
      reporter_id: user.id,
      target_type: reportVideo ? "video" : "profile",
      target_id: reportVideo?.id ?? reportProfile?.user_id ?? "",
      reason: reportReason.trim(),
    });
    if (error) toast.error("Report জমা হয়নি");
    else {
      toast.success("Report পর্যালোচনার জন্য পাঠানো হয়েছে");
      setReportVideo(null);
      setReportProfile(null);
      setReportReason("");
    }
  };

  const saveProfileEdit = async () => {
    if (!user?.id || !profile) return;
    setSaving(true);
    const { error } = await supabase.from("reels_profiles").update({
      full_name: profileNameDraft.trim(),
      ssc_batch: profileBatchDraft.trim(),
      bio: profileBioDraft.trim(),
    }).eq("user_id", user.id);
    if (error) {
      toast.error("Profile সংরক্ষণ হয়নি");
      setSaving(false);
      return;
    }
    await supabase.from("profiles").update({ full_name: profileNameDraft.trim(), ssc_batch: profileBatchDraft.trim() }).eq("user_id", user.id);
    setProfileEditOpen(false);
    await loadWorkspace();
    toast.success("Profile আপডেট হয়েছে");
    setSaving(false);
  };

  const openProfileEdit = () => {
    setProfileNameDraft(profile?.full_name ?? "");
    setProfileBatchDraft(profile?.ssc_batch ?? "");
    setProfileBioDraft(profile?.bio ?? "");
    setProfileEditOpen(true);
  };

  const shareLink = async (url: string, title: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        toast.success("শেয়ার করা হয়েছে");
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
      await navigator.clipboard.writeText(url);
      toast.success("Share link কপি হয়েছে");
    } catch {
      setShareUrl(url);
      setShareDialogOpen(true);
    }
  };

  const shareProfile = async (target: ProfileRow | null = profile) => {
    if (!target) return;
    await shareLink(createReelsProfileShareUrl(window.location.origin, target.handle), `${target.full_name} on SSC Reels`);
  };

  const sharePost = async (video: VideoItem) => {
    await shareLink(createReelsPostShareUrl(window.location.origin, video.id), "SSC Reels post");
  };

  const copyShareLink = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
      await navigator.clipboard.writeText(shareUrl);
      setShareDialogOpen(false);
      toast.success("Share link কপি হয়েছে");
    } catch {
      toast.error("Link কপি করা যায়নি");
    }
  };

  const markNotificationsRead = async () => {
    if (!user?.id) return;
    const unreadIds = notifications.filter((item) => !item.read_at).map((item) => item.id);
    if (!unreadIds.length) return;
    const { error } = await supabase.from("reels_notifications").update({ read_at: new Date().toISOString() }).in("id", unreadIds);
    if (error) toast.error("Notification পড়া হিসেবে চিহ্নিত হয়নি");
    else {
      setNotifications((current) => current.map((item) => unreadIds.includes(item.id) ? { ...item, read_at: new Date().toISOString() } : item));
    }
  };

  const openNotifications = () => {
    setNotificationOpen(true);
    void markNotificationsRead();
  };

  const profileId = profile ? `SSR-${profile.user_id.slice(0, 8).toUpperCase()}` : "";
  const viewingSharedProfile = Boolean(sharedProfile && sharedProfile.user_id !== user?.id);
  const sharedProfileVideos = sharedProfile ? videos.filter((video) => video.user_id === sharedProfile.user_id) : [];

  if (loading) {
    return <AppLayout wide><div data-reels-page className="grid min-h-[50dvh] place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div></AppLayout>;
  }

  if (!user || isGuest) {
    return (
      <AppLayout wide>
        <main data-reels-page className="mx-auto max-w-2xl space-y-4 px-4 py-10 text-center">
          <Clapperboard className="mx-auto h-10 w-10 text-primary" />
          <h1 className="text-xl font-bold text-foreground">SSC Reels</h1>
          <p className="text-sm text-muted-foreground">Reels ID, প্রকাশনা ও ব্যক্তিগত Inbox-এর জন্য একটি account দরকার।</p>
        </main>
      </AppLayout>
    );
  }

  if (!profile && !sharedProfile) {
    return (
      <AppLayout wide>
        <main data-reels-page className="mx-auto max-w-xl space-y-6 px-4 py-8">
          <header className="flex items-center gap-3 border-b border-border pb-5">
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-primary/10 text-primary"><Clapperboard className="h-6 w-6" /></span>
            <div><p className="text-xs font-semibold text-muted-foreground">SSC MASTER AI · COMMUNITY</p><h1 className="text-2xl font-black text-foreground">SSC Reels ID</h1></div>
          </header>
          <form onSubmit={(event) => void createProfile(event)} className="space-y-4">
            <div className="space-y-1.5"><label htmlFor="reels-full-name" className="text-sm font-semibold text-foreground">Full Name</label><Input id="reels-full-name" value={profileName} onChange={(event) => setProfileName(event.target.value)} maxLength={80} required placeholder="তোমার পুরো নাম" /></div>
            <div className="space-y-1.5"><label htmlFor="reels-username" className="text-sm font-semibold text-foreground">User Name</label><Input id="reels-username" value={profileUsername} onChange={(event) => setProfileUsername(event.target.value)} maxLength={30} required placeholder="যেমন ssc_student27" autoComplete="username" /><p className="text-[10px] text-muted-foreground">৩–৩০টি ইংরেজি অক্ষর, সংখ্যা, dot বা underscore</p></div>
            <div className="space-y-1.5"><label htmlFor="reels-batch" className="text-sm font-semibold text-foreground">SSC Batch</label><Input id="reels-batch" value={profileBatch} onChange={(event) => setProfileBatch(event.target.value)} maxLength={20} required placeholder="যেমন 2027" /></div>
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">Profile ছবি</p>
              <label className="flex cursor-pointer items-center gap-3 border border-dashed border-border p-3 text-sm text-muted-foreground hover:bg-muted/40">
                {avatarPreview ? <img src={avatarPreview} alt="ছবির preview" className="h-14 w-14 rounded-full object-cover" /> : <span className="grid h-14 w-14 place-items-center rounded-full bg-muted text-primary"><Camera className="h-5 w-5" /></span>}
                <span className="min-w-0 flex-1 truncate">{avatarFile?.name ?? "ছবি বেছে নাও · সর্বোচ্চ ৮ MB"}</span><ImagePlus className="h-4 w-4 shrink-0" />
                <input type="file" accept="image/*" className="sr-only" onChange={chooseAvatar} />
              </label>
            </div>
            <Button type="submit" disabled={saving || !profileName.trim() || !normalizeReelsUsername(profileUsername) || !profileBatch.trim() || !avatarFile} className="w-full gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{saving ? "ID তৈরি হচ্ছে…" : "Create ID"}</Button>
            <p className="text-xs leading-relaxed text-muted-foreground">এই ID তোমার SSC Master AI account-এর সঙ্গে যুক্ত থাকবে। আলাদা Password বা দ্বিতীয় Login লাগবে না।</p>
          </form>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout wide hideNav={tab === "reels"}>
      <main data-reels-page className={`mx-auto w-full max-w-5xl px-3 pb-4 sm:px-5 ${tab === "reels" ? "pt-0" : "pt-14"}`}>
        <header className={`fixed inset-x-0 top-0 z-50 mx-auto flex w-full max-w-5xl items-center gap-2 px-3 pb-2 pt-[max(0.45rem,env(safe-area-inset-top))] ${tab === "reels" ? "bg-gradient-to-b from-slate-950/75 to-transparent" : "border-b border-cyan-300/25 bg-slate-950/85 shadow-[0_8px_30px_rgba(0,0,0,.35)] backdrop-blur-xl"}`}>
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-10 w-10 shrink-0 rounded-full border border-cyan-300/55 bg-slate-950/65 text-white shadow-[0_0_14px_rgba(34,211,238,.25)] hover:bg-white/10 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        {tab === "reels" && <div className="relative shrink-0">
          <Button type="button" variant="ghost" size="icon" aria-label="Create Reel, Post or Story" aria-expanded={createMenuOpen} onClick={() => setCreateMenuOpen((open) => !open)} className="h-10 w-10 rounded-full border border-white/35 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_8px_24px_rgba(0,0,0,.28)] backdrop-blur-2xl hover:bg-white/20 hover:text-white">
            <Plus className={`h-5 w-5 transition-transform ${createMenuOpen ? "rotate-45" : ""}`} />
          </Button>
          {createMenuOpen && <div className="absolute left-0 top-12 z-[70] w-48 overflow-hidden rounded-2xl border border-white/20 bg-slate-950/85 p-1.5 text-white shadow-2xl backdrop-blur-2xl">
            <button type="button" onClick={() => { setCreateMenuOpen(false); setPostMediaType("video"); setVideoDialogOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-white/10"><Clapperboard className="h-4 w-4 text-cyan-300" />Reels / Video</button>
            <button type="button" onClick={() => { setCreateMenuOpen(false); setPostMediaType("image"); setVideoDialogOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-white/10"><ImagePlus className="h-4 w-4 text-cyan-300" />Photo Post</button>
            <button type="button" onClick={() => { setCreateMenuOpen(false); storyInputRef.current?.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-white/10"><Sparkles className="h-4 w-4 text-cyan-300" />Story</button>
            <button type="button" onClick={() => { setCreateMenuOpen(false); videoInputRef.current?.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-white/10"><Camera className="h-4 w-4 text-cyan-300" />Camera / Record</button>
            <button type="button" onClick={() => { setCreateMenuOpen(false); videoInputRef.current?.click(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-white/10"><Upload className="h-4 w-4 text-cyan-300" />Choose Video</button>
            <button type="button" onClick={() => { setCreateMenuOpen(false); setPostMediaType("video"); setVideoDialogOpen(true); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs hover:bg-white/10"><Scissors className="h-4 w-4 text-cyan-300" />Video Editing</button>
          </div>}
        </div>}
        <nav aria-label="SSC Reels sections" className="mx-auto flex min-w-0 items-center gap-1 rounded-full border border-cyan-300/45 bg-slate-950/55 p-1 shadow-[0_0_18px_rgba(34,211,238,.28)] backdrop-blur-xl">
          {([
            ["reels", "Home", Clapperboard], ["friends", "Friend", Users], ["inbox", "Inbox", MessageCircle],
          ] as const).map(([key, label, Icon]) => (
            <Button variant="ghost" key={key} type="button" aria-label={label} aria-current={tab === key ? "page" : undefined} onClick={() => changeTab(key)} className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition-all duration-200 hover:bg-cyan-300/15 hover:text-white ${tab === key ? "border-cyan-300/70 bg-gradient-to-b from-cyan-300/25 to-blue-500/20 text-white shadow-[0_0_14px_rgba(34,211,238,.32)]" : "border-transparent text-white/75"}`}>
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </Button>
          ))}
        </nav>
        <Button type="button" variant="ghost" size="icon" aria-label="Profile" onClick={() => changeTab("profile")} className="h-10 w-10 shrink-0 rounded-full border-2 border-cyan-300/70 bg-slate-950/70 p-0 shadow-[0_0_16px_rgba(34,211,238,.55)] hover:bg-white/10">
          <Avatar src={avatarUrls[user.id]} name={profile?.full_name ?? "Profile"} size="sm" />
        </Button>
        </header>

        <div className="space-y-4 pb-4">
          {requestedPostUnavailable && requestedVideoId && <p role="status" className="border-y border-border py-2 text-center text-xs text-muted-foreground">এই Post দেখা যাচ্ছে না বা লিংকটি আর সক্রিয় নেই।</p>}
          {(likesUnavailable || commentsCountUnavailable) && tab === "reels" && <p role="status" className="border-y border-border py-2 text-center text-xs text-muted-foreground">কিছু Like বা Comment সংখ্যা আনা যায়নি; আবার লোড করে দেখো।</p>}
          <input ref={storyInputRef} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" className="hidden" onChange={chooseStory} />

          {tab === "reels" && (
            <section aria-label="Explore Reels" className="relative">
              {loading ? <LoadingLine /> : feedLoadError ? (
                <EmptyState icon={<FileVideo2 className="h-8 w-8" />} title="Reels আনা যায়নি" description="সংযোগ ঠিক করে আবার চেষ্টা করো।" action={<Button type="button" variant="outline" onClick={() => void loadWorkspace()} className="gap-2"><RefreshCw className="h-4 w-4" />আবার চেষ্টা</Button>} />
              ) : displayedVideos.length ? (
                <div ref={reelsFeedRef} onScroll={handleReelsFeedScroll} className="fixed inset-0 z-40 h-[100dvh] w-full snap-y snap-mandatory overflow-y-auto bg-foreground scrollbar-hide sm:px-3" data-testid="reels-feed">
                  {displayedVideos.map((video) => (
                    <article key={video.id} className="relative mx-auto h-[100dvh] w-[min(100%,calc(100dvh*0.5625))] snap-start snap-always overflow-hidden sm:rounded-xl" aria-label={`Reel by ${video.creator?.full_name ?? "SSC creator"}`}>
                      {video.signedUrl ? video.media_type === "image" ? <FeedImage src={video.signedUrl} onFirstView={() => void registerVideoView(video.id)} label={`Photo by ${video.creator?.full_name ?? "SSC creator"}`} /> : <FeedVideo src={video.signedUrl} poster={video.thumbnailUrl ?? undefined} onFirstPlay={() => void registerVideoView(video.id)} label={`Video by ${video.creator?.full_name ?? "SSC creator"}`} /> : <div className="grid h-full place-items-center text-center text-sm text-background/70"><FileVideo2 className="mb-2 h-8 w-8" /><span>এই post-টি এখন দেখা যাচ্ছে না</span></div>}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-transparent px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-24 pr-20 text-white">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={video.avatarUrl} name={video.creator?.full_name ?? "SSC"} size="md" />
                          <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold">{video.creator?.full_name ?? "SSC Creator"} <span className="font-normal text-white/65">@{video.creator?.handle ?? "creator"}</span></p><p className="text-[10px] text-cyan-100/80">SSC Master AI · Creator</p></div>
                          {video.user_id !== user.id && <span className="pointer-events-auto"><Button type="button" size="sm" variant="outline" aria-pressed={video.following} onClick={() => void toggleFollow(video.user_id, video.following)} className="h-8 rounded-full border-cyan-200/70 bg-slate-900/55 px-4 text-xs text-white backdrop-blur-xl hover:bg-cyan-300/15">{video.following ? "Following" : "Follow"}</Button></span>}
                        </div>
                        {video.caption && <p className="max-w-[82%] whitespace-pre-wrap break-words text-sm leading-snug">{video.caption}</p>}
                        <div className="flex max-w-[82%] items-center gap-2 rounded-full border border-cyan-200/45 bg-slate-950/65 px-3 py-2 text-[11px] shadow-[0_0_16px_rgba(34,211,238,.18)] backdrop-blur-xl">
                          <Music2 className="h-4 w-4 shrink-0 text-cyan-200" /><span className="min-w-0 flex-1 truncate">{video.musicTrack ? `${video.musicTrack.title} · ${video.musicTrack.artist}` : `Original Sound · ${video.creator?.full_name ?? "SSC Creator"}`}</span><span className="text-cyan-100/70">⌄</span>
                        </div>
                      </div>
                      <div className="absolute bottom-[max(6rem,env(safe-area-inset-bottom)+5rem)] right-2 flex flex-col items-center gap-3 text-white">
                        <div className="rounded-full border border-cyan-200/55 bg-slate-950/55 p-1 shadow-[0_0_16px_rgba(34,211,238,.28)] backdrop-blur-xl"><Avatar src={video.avatarUrl} name={video.creator?.full_name ?? "SSC"} size="sm" /></div>
                        <Button type="button" variant="ghost" size="icon" aria-label={video.liked ? "Unlike Reel" : "Like Reel"} title={video.liked ? "Unlike" : "Like"} aria-pressed={video.liked} disabled={pendingLikeIds.has(video.id)} onClick={() => void toggleLike(video)} className="h-12 w-12 flex-col gap-0 rounded-full border border-cyan-200/50 bg-slate-950/55 p-1 text-[10px] text-white shadow-[0_0_15px_rgba(34,211,238,.22)] backdrop-blur-xl hover:bg-cyan-300/15 hover:text-white"><Heart className={`h-5 w-5 ${video.liked ? "fill-current text-rose-400" : ""}`} />{likesUnavailable ? "—" : video.likeCount}</Button>
                        <Button type="button" variant="ghost" size="icon" aria-label="View comments" title="Comments" disabled={commentsLoading} onClick={() => void openComments(video)} className="h-12 w-12 flex-col gap-0 rounded-full border border-cyan-200/50 bg-slate-950/55 p-1 text-[10px] text-white shadow-[0_0_15px_rgba(34,211,238,.22)] backdrop-blur-xl hover:bg-cyan-300/15 hover:text-white"><MessageCircle className="h-5 w-5" />{commentsCountUnavailable ? "—" : video.commentCount}</Button>
                        <Button type="button" variant="ghost" size="icon" aria-label={video.saved ? "Remove saved Reel" : "Save Reel"} aria-pressed={video.saved} onClick={() => void toggleSave(video)} className="h-12 w-12 rounded-full border border-cyan-200/50 bg-slate-950/55 p-1 text-white shadow-[0_0_15px_rgba(34,211,238,.22)] backdrop-blur-xl hover:bg-cyan-300/15 hover:text-white"><Bookmark className={`h-5 w-5 ${video.saved ? "fill-current" : ""}`} /></Button>
                        <Button type="button" variant="ghost" size="icon" aria-label="Share Reel" title="Share" onClick={() => void sharePost(video)} className="h-12 w-12 rounded-full border border-cyan-200/50 bg-slate-950/55 p-1 text-white shadow-[0_0_15px_rgba(34,211,238,.22)] backdrop-blur-xl hover:bg-cyan-300/15 hover:text-white"><Share2 className="h-5 w-5" /></Button>
                        <Button type="button" variant="ghost" size="icon" aria-label="Report this Reel" onClick={() => setReportVideo(video)} className="h-12 w-12 rounded-full border border-cyan-200/50 bg-slate-950/55 p-1 text-white shadow-[0_0_15px_rgba(34,211,238,.22)] backdrop-blur-xl hover:bg-cyan-300/15 hover:text-white"><MoreHorizontal className="h-5 w-5" /></Button>
                      </div>
                    </article>
                  ))}
                  {(hasMoreVideos || loadingMoreVideos) && <div className="grid min-h-20 place-items-center border-t border-background/15 p-3">
                    {loadingMoreVideos ? <p role="status" className="flex items-center gap-2 text-xs text-background"><Loader2 className="h-4 w-4 animate-spin" />আরও Reel আসছে…</p> : <Button type="button" variant="secondary" size="sm" onClick={() => void loadMoreVideos()}>আরও Reel দেখো</Button>}
                  </div>}
                </div>
              ) : (
                hasMoreVideos ? <EmptyState icon={<Clapperboard className="h-8 w-8" />} title="আরও Reel আছে" description="আরও প্রকাশিত Reel দেখতে চালিয়ে যাও।" action={<Button type="button" disabled={loadingMoreVideos} onClick={() => void loadMoreVideos()} className="gap-2">{loadingMoreVideos ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}আরও Reel দেখো</Button>} /> : <EmptyState icon={<Clapperboard className="h-8 w-8" />} title="এখনো কোনো Reel নেই" description="নিজের শেখা, গল্প বা সৃজনশীল ভিডিও দিয়ে শুরু করো।" action={<Button type="button" onClick={() => setVideoDialogOpen(true)} className="gap-2"><Upload className="h-4 w-4" />প্রথম Reel প্রকাশ করো</Button>} />
              )}
            </section>
          )}

          {tab === "friends" && (
            <section className="space-y-4" aria-label="Friends">
              <form onSubmit={(event) => { event.preventDefault(); void submitCreatorSearch(); }} className="flex gap-2"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Friend-এর নাম বা @handle খুঁজো" aria-label="Find friends" className="rounded-full pl-9" /></div><Button type="submit" variant="outline" size="icon" aria-label="Search friends" className="rounded-full"><Search className="h-4 w-4" /></Button></form>
              {searchResults.length > 0 && <div className="divide-y divide-border">{searchResults.map((creator) => <div key={creator.user_id} className="flex items-center gap-3 py-3"><Avatar src={creator.avatarUrl} name={creator.full_name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{creator.full_name}</p><p className="text-[10px] text-muted-foreground">@{creator.handle}</p></div>{creator.user_id !== user.id && <><Button type="button" size="sm" variant={creator.followed ? "outline" : "default"} onClick={() => void toggleFollow(creator.user_id, creator.followed)} className="rounded-full">{creator.followed ? "Following" : "Follow"}</Button><Button type="button" size="icon" variant="ghost" aria-label={`Message ${creator.full_name}`} onClick={() => void beginConversation(creator.user_id)}><MessageCircle className="h-4 w-4" /></Button></>}</div>)}</div>}
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3"><div><h2 className="text-base font-bold text-foreground">Friends · Stories</h2><p className="text-xs text-muted-foreground">২৪ ঘণ্টা পর নিজে থেকেই অদৃশ্য হবে</p></div><Button type="button" variant="outline" onClick={() => storyInputRef.current?.click()} className="gap-2"><Plus className="h-4 w-4" />Story যোগ করো</Button></div>
              {stories.length ? <div className="flex gap-4 overflow-x-auto py-2">{stories.map((story) => <button key={story.id} type="button" onClick={() => void openStory(story)} className="flex w-20 shrink-0 flex-col items-center gap-2 text-center"><span className="rounded-full border-2 border-primary p-1"><Avatar src={story.avatarUrl} name={story.creator?.full_name ?? "SSC"} size="md" /></span><span className="w-full truncate text-[10px] font-semibold text-foreground">{story.user_id === user.id ? "Your story" : story.creator?.full_name ?? "SSC Creator"}</span></button>)}</div> : <EmptyState icon={<Sparkles className="h-8 w-8" />} title="কোনো Active Story নেই" description="তোমার পড়াশোনা বা দিনের মুহূর্ত ২৪ ঘণ্টার Story হিসেবে শেয়ার করো।" action={<Button type="button" onClick={() => storyInputRef.current?.click()} className="gap-2"><ImagePlus className="h-4 w-4" />Story তৈরি করো</Button>} />}
              <div className="border-t border-border pt-3"><h3 className="mb-3 text-sm font-bold text-foreground">Stories দেখতে পারো</h3><div className="divide-y divide-border">{stories.map((story) => <div key={`story-list-${story.id}`} className="flex items-center gap-3 py-2.5"><Avatar src={story.avatarUrl} name={story.creator?.full_name ?? "SSC"} size="sm" /><button type="button" onClick={() => void openStory(story)} className="min-w-0 flex-1 text-left"><span className="block truncate text-xs font-semibold text-foreground">{story.creator?.full_name ?? "SSC Creator"}</span><span className="text-[10px] text-muted-foreground">মেয়াদ শেষ {new Date(story.expires_at).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" })}</span></button><Button type="button" variant="ghost" size="icon" aria-label="Open story" onClick={() => void openStory(story)} className="h-8 w-8"><ChevronRight className="h-4 w-4" /></Button></div>)}</div></div>
            </section>
          )}

          {tab === "inbox" && (
            <section className="grid min-h-[62dvh] overflow-hidden rounded-3xl border border-border bg-card md:grid-cols-[minmax(190px,0.7fr)_minmax(0,1.3fr)]" aria-label="SSC Reels inbox">
              <aside className={`${activeConversationId ? "hidden md:block" : ""} border-b border-border md:border-b-0 md:border-r`}>
                <div className="flex items-center justify-between px-4 pt-4 pb-2"><h2 className="text-lg font-black text-foreground">@{profile?.handle ?? "SSC Reels"}</h2><Button type="button" variant="ghost" size="icon" aria-label="Find a creator to message" title="Search creators" onClick={() => changeTab("profile")} className="h-8 w-8"><Search className="h-4 w-4" /></Button></div>
                <button type="button" onClick={() => changeTab("profile")} className="mx-4 mb-3 flex w-[calc(100%-2rem)] items-center gap-2 rounded-xl bg-muted px-3 py-2 text-left text-sm text-muted-foreground"><Search className="h-4 w-4" />Search</button><div className="flex items-center justify-between px-4 pb-2"><span className="text-sm font-bold text-foreground">Messages</span><span className="text-sm font-semibold text-primary">Requests{incomingRequestCount > 0 ? ` (${incomingRequestCount})` : ""}</span></div><div className="max-h-[55dvh] overflow-y-auto">{conversations.map((conversation) => {
                  const partnerId = conversation.participant_a === user.id ? conversation.participant_b : conversation.participant_a;
                  const partner = creatorProfiles[partnerId];
                  const latest = messages.filter((message) => message.conversation_id === conversation.id).at(-1);
                  return <Button key={conversation.id} type="button" variant="ghost" onClick={() => setActiveConversationId(conversation.id)} className={`h-auto w-full justify-start gap-3 rounded-none px-4 py-2.5 text-left ${activeConversationId === conversation.id ? "bg-muted" : ""}`}><span className="shrink-0 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[2px]"><span className="block rounded-full bg-card p-[2px]"><Avatar src={avatarUrls[partnerId]} name={partner?.full_name ?? "SSC"} size="sm" /></span></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-foreground">{partner?.full_name ?? "SSC Creator"}</span><span className="block truncate text-[10px] font-normal text-muted-foreground">{latest?.body || (latest?.attachment_path ? "মিডিয়া পাঠানো হয়েছে" : "নতুন conversation")}</span></span>{conversation.request_status === "pending" && <span className="shrink-0 text-[9px] text-primary">{conversation.created_by === user.id ? "Sent" : "Request"}</span>}</Button>;
                })}{conversations.length === 0 && <p className="px-3 py-5 text-xs leading-relaxed text-muted-foreground">এখনো কোনো message নেই। Creator খুঁজে Profile থেকে message শুরু করো।</p>}</div>
              </aside>
              <div className={`${activeConversationId ? "flex" : "hidden md:flex"} min-h-[56dvh] flex-col`}>
                {activeConversation ? <>
                  <header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5"><Button type="button" variant="ghost" size="icon" aria-label="Back to Inbox" onClick={() => setActiveConversationId(null)} className="h-8 w-8 md:hidden"><ChevronRight className="h-4 w-4 rotate-180" /></Button><Avatar src={activeConversationPartnerId ? avatarUrls[activeConversationPartnerId] : null} name={activeConversationPartner?.full_name ?? "SSC"} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{activeConversationPartner?.full_name ?? "SSC Creator"}</p><p className="text-[10px] text-muted-foreground">@{activeConversationPartner?.handle ?? "creator"}</p></div>{incomingMessageRequest && activeConversation && <><Button type="button" size="sm" onClick={() => void updateMessageRequest(activeConversation.id, "accepted")}>Accept</Button><Button type="button" size="sm" variant="outline" onClick={() => void updateMessageRequest(activeConversation.id, "declined")}>Decline</Button></>}{outgoingMessageRequest && <span className="text-[10px] text-muted-foreground">Request sent</span>}{activeConversationPartnerId && (blockedByIds.includes(activeConversationPartnerId) ? <span className="text-[10px] text-muted-foreground">Blocked</span> : <Button type="button" size="sm" variant="outline" onClick={() => void toggleBlock(activeConversationPartnerId)}>{blockedIds.includes(activeConversationPartnerId) ? "Unblock" : "Block"}</Button>)}</header>
                  <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite">{activeMessages.map((message) => <div key={message.id} className={`flex ${message.sender_id === user.id ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] space-y-1 ${message.sender_id === user.id ? "text-right" : ""}`}>{message.attachment_path && message.signedUrl && (message.attachment_type === "video" ? <video src={message.signedUrl} controls playsInline className="max-h-64 max-w-full border border-border" /> : <img src={message.signedUrl} alt="বার্তার সংযুক্ত ছবি" className="max-h-64 max-w-full border border-border object-contain" />)}{message.body && <p className={`inline-block break-words rounded-3xl px-4 py-2 text-left text-sm ${message.sender_id === user.id ? "bg-gradient-to-r from-violet-600 to-blue-500 text-white" : "bg-muted text-foreground"}`}>{message.body}</p>}<span className="block text-[9px] text-muted-foreground">{new Date(message.created_at).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" })}</span></div></div>)}</div>
                  <form onSubmit={(event) => void sendMessage(event)} className="p-3">{incomingMessageRequest && <p className="mb-2 text-[10px] text-muted-foreground">Message পাঠানোর আগে এই request Accept করো।</p>}<div className="flex items-end gap-2 rounded-full border border-border bg-muted/50 px-1.5 py-1"><Button type="button" variant="ghost" size="icon" aria-label="Attach photo or video" title="Attach photo or video" disabled={activeConversationBlocked || incomingMessageRequest} onClick={() => messageInputRef.current?.click()} className="h-9 w-9 shrink-0"><ImagePlus className="h-4 w-4" /></Button><input ref={messageInputRef} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" className="hidden" onChange={(event) => setMessageFile(event.target.files?.[0] ?? null)} /><div className="min-w-0 flex-1">{messageFile && <p className="truncate px-1 pb-1 text-[10px] text-muted-foreground">{messageFile.name} <Button type="button" variant="ghost" size="icon" aria-label="Remove attachment" onClick={() => setMessageFile(null)} className="h-5 w-5"><X className="h-3 w-3" /></Button></p>}<Textarea value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} rows={1} maxLength={2000} placeholder="Message..." aria-label="Message" disabled={activeConversationBlocked || incomingMessageRequest} className="min-h-9 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0" /></div><Button type="submit" size="icon" aria-label="Send message" disabled={saving || activeConversationBlocked || incomingMessageRequest || (!messageDraft.trim() && !messageFile)} className="h-9 w-9 shrink-0 rounded-full"><Send className="h-4 w-4" /></Button></div></form>
                </> : <EmptyState icon={<MessageCircle className="h-8 w-8" />} title="একটি conversation বেছে নাও" description="শুধু conversation-এর দুইজনই বার্তা ও সংযুক্ত মিডিয়া দেখতে পারবে।" action={null} />}
              </div>
            </section>
          )}

          {tab === "profile" && (viewingSharedProfile && sharedProfile ? (
            <section className="space-y-5" aria-label={`Profile @${sharedProfile.handle}`}>
              <div className="flex items-center gap-5">
                <Avatar src={avatarUrls[sharedProfile.user_id]} name={sharedProfile.full_name} size="lg" />
                <div className="min-w-0 flex-1"><p className="text-lg font-black text-foreground">{sharedProfile.full_name}</p><p className="truncate text-xs text-muted-foreground">@{sharedProfile.handle} · SSC Batch {sharedProfile.ssc_batch}</p><p className="mt-1 text-sm text-muted-foreground">{sharedProfile.bio}</p></div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant={followingIds.includes(sharedProfile.user_id) ? "outline" : "default"} onClick={() => void toggleFollow(sharedProfile.user_id, followingIds.includes(sharedProfile.user_id))} className="flex-1 gap-2"><UserPlus className="h-4 w-4" />{followingIds.includes(sharedProfile.user_id) ? "Following" : "Follow"}</Button>
                <Button type="button" variant="secondary" size="icon" aria-label="Message creator" title="Message" disabled={!profile || blockedIds.includes(sharedProfile.user_id) || blockedByIds.includes(sharedProfile.user_id)} onClick={() => void beginConversation(sharedProfile.user_id)}><MessageCircle className="h-4 w-4" /></Button>
                <Button type="button" variant="secondary" size="icon" aria-label="Share Profile" title="Share profile" onClick={() => void shareProfile(sharedProfile)}><Share2 className="h-4 w-4" /></Button>
              </div>
              <div><h2 className="mb-3 text-sm font-bold text-foreground">প্রকাশিত Posts · {sharedProfileVideos.length}</h2>{sharedProfileVideos.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{sharedProfileVideos.map((video) => <Button key={video.id} type="button" variant="ghost" onClick={() => setSearchParams({ video: video.id })} className="h-auto overflow-hidden border border-border p-0 text-left"><div className="w-full"><div className="grid aspect-[3/4] place-items-center bg-muted">{video.media_type === "image" && video.signedUrl ? <img src={video.signedUrl} alt="Photo post" className="h-full w-full object-cover" /> : video.thumbnailUrl ? <img src={video.thumbnailUrl} alt="Reel thumbnail" className="h-full w-full object-cover" /> : video.signedUrl ? <video src={video.signedUrl} preload="metadata" muted className="h-full w-full object-cover" /> : <FileVideo2 className="h-6 w-6 text-muted-foreground" />}</div><span className="block w-full truncate p-2 text-[10px] text-foreground">{video.caption || "Untitled Post"}</span></div></Button>)}</div> : <p className="border-y border-border py-6 text-center text-xs text-muted-foreground">কোনো প্রকাশিত Post নেই।</p>}</div>
            </section>
          ) : profile ? (
            <section className="space-y-5" aria-label="SSC Reels profile">
              <div className="flex items-center gap-5">
                <button type="button" onClick={openProfileEdit} aria-label="Profile ছবি বদলাও" className="relative shrink-0 rounded-full p-1 ring-4 ring-primary">
                  {avatarUrls[user.id] ? <img src={avatarUrls[user.id]} alt={profile.full_name} className="h-20 w-20 rounded-full object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-full bg-muted text-2xl font-bold text-primary">{profile.full_name.slice(0, 1).toUpperCase()}</span>}
                  <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground"><Plus className="h-4 w-4" /></span>
                </button>
                <div className="grid flex-1 grid-cols-3 text-center">
                  <div><p className="text-lg font-bold text-foreground">{videos.filter((item) => item.user_id === user.id).length}</p><p className="text-xs text-muted-foreground">Posts</p></div>
                  <div><p className="text-lg font-bold text-foreground">{followerCount}</p><p className="text-xs text-muted-foreground">Followers</p></div>
                  <div><p className="text-lg font-bold text-foreground">{followingCount}</p><p className="text-xs text-muted-foreground">Following</p></div>
                </div>
              </div>
              <div><h2 className="break-words text-lg font-black text-foreground">{profile.full_name}</h2><p className="text-xs text-muted-foreground">@{profile.handle} · SSC Batch {profile.ssc_batch}</p>{profile.bio && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{profile.bio}</p>}</div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" onClick={openProfileEdit} className="h-11 flex-1 rounded-full font-bold">Edit Profile</Button>
                <Button type="button" variant="secondary" size="icon" aria-label="Find friends" onClick={() => changeTab("friends")} className="h-11 w-11 rounded-full"><UserPlus className="h-4 w-4" /></Button>
                <Button type="button" variant="secondary" size="icon" aria-label="Notifications" onClick={openNotifications} className="relative h-11 w-11 rounded-full"><Bell className="h-4 w-4" />{unreadNotifications > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive" />}</Button>
                <Button type="button" variant="secondary" size="icon" aria-label="Share Profile" onClick={() => void shareProfile()} className="h-11 w-11 rounded-full"><Share2 className="h-4 w-4" /></Button>
              </div>
              <div className="flex gap-5">
                <button type="button" onClick={() => storyInputRef.current?.click()} className="flex w-16 flex-col items-center gap-1.5"><span className="grid h-16 w-16 place-items-center rounded-full border-2 border-dashed border-primary bg-primary/5 text-foreground"><Plus className="h-5 w-5" /></span><span className="text-[11px] font-semibold text-foreground">Create Story</span></button>
                {stories.filter((story) => story.user_id === user.id).slice(0, 1).map((story) => <button key={story.id} type="button" onClick={() => void openStory(story)} className="flex w-16 flex-col items-center gap-1.5"><span className="grid h-16 w-16 place-items-center rounded-full border-2 border-primary bg-primary/10 text-foreground"><Play className="h-5 w-5" /></span><span className="w-full truncate text-[11px] font-semibold text-foreground">{profile.full_name}</span></button>)}
              </div>
              <div className="grid grid-cols-3 border-b border-border" aria-label="Profile content">
                <span className="flex justify-center border-b-2 border-primary py-2 text-primary"><Grid3X3 className="h-5 w-5" /></span>
                <button type="button" aria-label="Reels feed" onClick={() => changeTab("reels")} className="flex justify-center py-2 text-muted-foreground"><Play className="h-5 w-5" /></button>
                <button type="button" aria-label="Friends" onClick={() => changeTab("friends")} className="flex justify-center py-2 text-muted-foreground"><Users className="h-5 w-5" /></button>
              </div>
              <form onSubmit={(event) => { event.preventDefault(); void submitCreatorSearch(); }} className="flex gap-2"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Creator-এর নাম বা @handle খুঁজো" aria-label="Find creators" className="pl-9" /></div><Button type="submit" variant="outline" size="icon" aria-label="Search creators" disabled={searching}>{searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button></form>
              {searchResults.length > 0 && <div className="divide-y divide-border border-y border-border">{searchResults.map((creator) => <div key={creator.user_id} className="flex items-center gap-3 py-3"><Avatar src={creator.avatarUrl} name={creator.full_name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-foreground">{creator.full_name}</p><p className="text-[10px] text-muted-foreground">@{creator.handle} · Batch {creator.ssc_batch}</p></div>{creator.user_id !== user.id && <><Button type="button" size="sm" variant={creator.followed ? "outline" : "default"} onClick={() => void toggleFollow(creator.user_id, creator.followed)}>{creator.followed ? "Following" : "Follow"}</Button><Button type="button" size="icon" variant="ghost" aria-label={`Message ${creator.full_name}`} onClick={() => void beginConversation(creator.user_id)}><MessageCircle className="h-4 w-4" /></Button><Button type="button" size="icon" variant="ghost" aria-label={`Report profile ${creator.full_name}`} title="Report profile" onClick={() => setReportProfile(creator)}><ShieldAlert className="h-4 w-4" /></Button>{!blockedByIds.includes(creator.user_id) && <Button type="button" variant="ghost" size="sm" onClick={() => void toggleBlock(creator.user_id)}>{blockedIds.includes(creator.user_id) ? "Unblock" : "Block"}</Button>}</>}</div>)}</div>}
              <div><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold text-foreground">তোমার প্রকাশিত Posts</h3><Button type="button" variant="outline" size="sm" onClick={() => setVideoDialogOpen(true)} className="gap-1.5"><Plus className="h-4 w-4" />Create</Button></div>{videos.filter((item) => item.user_id === user.id).length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{videos.filter((item) => item.user_id === user.id).map((video) => <button key={video.id} type="button" onClick={() => setSearchParams({ video: video.id })} className="overflow-hidden border border-border text-left"><div className="grid aspect-[3/4] place-items-center bg-muted">{video.media_type === "image" && video.signedUrl ? <img src={video.signedUrl} alt="Photo post" className="h-full w-full object-cover" /> : video.thumbnailUrl ? <img src={video.thumbnailUrl} alt="Reel thumbnail" className="h-full w-full object-cover" /> : video.signedUrl ? <video src={video.signedUrl} preload="metadata" muted className="h-full w-full object-cover" /> : <FileVideo2 className="h-6 w-6 text-muted-foreground" />}</div><span className="block truncate p-2 text-[10px] text-foreground">{video.caption || "Untitled Post"}</span></button>)}</div> : <p className="border-y border-border py-6 text-center text-xs text-muted-foreground">এখনো কোনো Post প্রকাশ করোনি।</p>}</div>
              <div><h3 className="mb-3 text-sm font-bold text-foreground">Saved posts</h3>{videos.filter((video) => video.saved).length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{videos.filter((video) => video.saved).map((video) => <button key={`saved-${video.id}`} type="button" onClick={() => changeTab("reels")} className="overflow-hidden border border-border text-left"><div className="grid aspect-[3/4] place-items-center bg-muted">{video.media_type === "image" && video.signedUrl ? <img src={video.signedUrl} alt="Saved photo post" className="h-full w-full object-cover" /> : video.signedUrl ? <video src={video.signedUrl} preload="metadata" muted className="h-full w-full object-cover" /> : <Bookmark className="h-6 w-6 text-muted-foreground" />}</div><span className="block truncate p-2 text-[10px] text-foreground">{video.caption || "Saved post"}</span></button>)}</div> : <p className="border-y border-border py-5 text-center text-xs text-muted-foreground">এখনো কোনো post Save করা হয়নি।</p>}</div>
            </section>
          ) : <EmptyState icon={<UserRound className="h-8 w-8" />} title="Reels ID দরকার" description="Profile খুলতে আগে SSC Reels ID তৈরি করো।" action={null} />)}
        </div>
      </main>

      <Dialog open={videoDialogOpen} onOpenChange={(open) => { setVideoDialogOpen(open); if (!open) { setVideoFile(null); setImageFile(null); setThumbnailFile(null); setPostMediaType("video"); } }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>নতুন Post প্রকাশ</DialogTitle><DialogDescription>নিজের ছবি বা ভিডিও শেয়ার করো। অন্যের মিডিয়া ব্যবহারের অনুমতি তোমার থাকতে হবে।</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Post media type"><Button type="button" variant={postMediaType === "image" ? "default" : "outline"} aria-pressed={postMediaType === "image"} onClick={() => { setPostMediaType("image"); setVideoFile(null); setThumbnailFile(null); }} className="gap-2"><ImagePlus className="h-4 w-4" />Photo Post</Button><Button type="button" variant={postMediaType === "video" ? "default" : "outline"} aria-pressed={postMediaType === "video"} onClick={() => { setPostMediaType("video"); setImageFile(null); }} className="gap-2"><Clapperboard className="h-4 w-4" />Video Reel</Button></div>
            {postMediaType === "image" ? imagePreview ? <img src={imagePreview} alt="Photo post preview" className="max-h-[45dvh] w-full border border-border bg-muted object-contain" /> : <Button type="button" variant="outline" onClick={() => imageInputRef.current?.click()} className="h-24 w-full flex-col gap-2 border-dashed"><ImagePlus className="h-5 w-5" />ছবি বেছে নাও · সর্বোচ্চ ৮ MB</Button> : videoPreview ? <video src={videoPreview} poster={thumbnailPreview ?? undefined} controls playsInline className="aspect-[9/14] max-h-[35dvh] w-full bg-muted object-contain" /> : <Button type="button" variant="outline" onClick={() => videoInputRef.current?.click()} className="h-24 w-full flex-col gap-2 border-dashed"><Upload className="h-5 w-5" />MP4, WebM বা QuickTime বেছে নাও</Button>}
            <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={chooseImage} />
            <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" capture="environment" className="hidden" onChange={chooseVideo} />
            {postMediaType === "video" && videoFile && <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
              <p className="flex items-center gap-2 truncate text-xs text-muted-foreground"><FileVideo2 className="h-4 w-4 shrink-0" />{videoFile.name}<Button type="button" variant="ghost" size="icon" aria-label="Remove video" onClick={() => { setVideoFile(null); setTrimStart(0); setTrimEnd(0); }} className="ml-auto h-7 w-7"><X className="h-3.5 w-3.5" /></Button></p>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-[11px] text-muted-foreground">Trim শুরু (সেকেন্ড)<input type="number" min="0" step="0.1" value={trimStart} onChange={(event) => setTrimStart(Math.max(0, Number(event.target.value) || 0))} className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground" /></label>
                <label className="space-y-1 text-[11px] text-muted-foreground">Trim শেষ (সেকেন্ড, ০ = শেষ পর্যন্ত)<input type="number" min="0" step="0.1" value={trimEnd} onChange={(event) => setTrimEnd(Math.max(0, Number(event.target.value) || 0))} className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground" /></label>
              </div>
              <Button type="button" variant="outline" disabled={trimBusy} onClick={() => void exportTrimmedVideo()} className="w-full gap-2"><Scissors className="h-4 w-4" />{trimBusy ? "ভিডিও Trim হচ্ছে…" : "Trim করে নতুন ভিডিও তৈরি করো"}</Button>
              <p className="text-[10px] leading-relaxed text-muted-foreground">Browser-এর MediaRecorder দিয়ে নির্বাচিত অংশ আলাদা WebM ভিডিও হিসেবে তৈরি হবে। Export সমর্থিত না হলে মূল ভিডিও অক্ষত থাকবে।</p>
            </div>}
            {postMediaType === "image" && imageFile && <p className="flex items-center gap-2 truncate text-xs text-muted-foreground"><ImagePlus className="h-4 w-4 shrink-0" />{imageFile.name}<Button type="button" variant="ghost" size="icon" aria-label="Remove photo" onClick={() => setImageFile(null)} className="ml-auto h-7 w-7"><X className="h-3.5 w-3.5" /></Button></p>}
            {postMediaType === "video" && <label className="flex cursor-pointer items-center gap-3 border border-dashed border-border p-3 text-xs text-muted-foreground hover:bg-muted/40">{thumbnailPreview ? <img src={thumbnailPreview} alt="Thumbnail preview" className="h-12 w-12 object-cover" /> : <span className="grid h-12 w-12 place-items-center bg-muted text-primary"><ImagePlus className="h-5 w-5" /></span>}<span className="min-w-0 flex-1 truncate">{thumbnailFile?.name ?? "Thumbnail বেছে নাও · ঐচ্ছিক"}</span><input ref={thumbnailInputRef} type="file" accept="image/*" className="sr-only" onChange={chooseThumbnail} /></label>}
            <Textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={2200} rows={3} placeholder="Caption লিখো, #হ্যাশট্যাগ যোগ করো" aria-label="Reel caption" />
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">গান বেছে নাও · Official Music<select value={musicSongId} onChange={(event) => setMusicSongId(event.target.value)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal"><option value="">কোনো গান নয়</option>{musicOptions.map((song) => <option key={song.id} value={song.id}>{song.title} — {song.artist}</option>)}</select></label>
            <label className="block space-y-1.5 text-xs font-semibold text-foreground">কারা দেখতে পারবে?<select value={videoPrivacy} onChange={(event) => setVideoPrivacy(event.target.value as typeof videoPrivacy)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal text-foreground"><option value="public">সবাই</option><option value="followers">শুধু Followers</option><option value="private">শুধু আমি</option></select></label>
            <Button type="button" onClick={() => void publishPost()} disabled={saving || (postMediaType === "image" ? !imageFile : !videoFile)} className="w-full gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{saving ? "আপলোড হচ্ছে…" : postMediaType === "image" ? "Publish Photo Post" : "Publish Reel"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(storyFile)} onOpenChange={(open) => { if (!open) setStoryFile(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle>Story প্রকাশ</DialogTitle><DialogDescription>ছবি বা ভিডিও ২৪ ঘণ্টার জন্য থাকবে।</DialogDescription></DialogHeader>
          <div className="space-y-4">{storyPreview && (mediaKindForFile(storyFile as File) === "video" ? <video src={storyPreview} controls playsInline className="max-h-[55dvh] w-full bg-muted object-contain" /> : <img src={storyPreview} alt="Story preview" className="max-h-[55dvh] w-full bg-muted object-contain" />)}<label className="block space-y-1.5 text-xs font-semibold text-foreground">কারা দেখতে পারবে?<select value={storyPrivacy} onChange={(event) => setStoryPrivacy(event.target.value as typeof storyPrivacy)} className="h-10 w-full border border-border bg-background px-3 text-sm font-normal text-foreground"><option value="public">সবাই</option><option value="followers">শুধু Followers</option></select></label><Button type="button" disabled={saving || !storyFile} onClick={() => void publishStory()} className="w-full">{saving ? "প্রকাশ হচ্ছে…" : "Story প্রকাশ করো"}</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(commentVideo)} onOpenChange={(open) => { if (!open) setCommentVideo(null); }}>
        <DialogContent className="max-h-[85dvh] overflow-hidden sm:max-w-lg">
          <DialogHeader><DialogTitle>মন্তব্য</DialogTitle><DialogDescription>{commentVideo?.creator?.full_name ?? "SSC Creator"} · {comments.length}টি মন্তব্য</DialogDescription></DialogHeader>
          <div className="max-h-[55dvh] space-y-3 overflow-y-auto border-y border-border py-3">{commentsLoading ? <LoadingLine /> : commentsLoadError ? <div className="space-y-2 py-5 text-center"><p className="text-xs text-muted-foreground">মন্তব্য আনা যায়নি।</p><Button type="button" variant="outline" size="sm" disabled={!commentVideo} onClick={() => { if (commentVideo) void openComments(commentVideo); }} className="gap-2"><RefreshCw className="h-3.5 w-3.5" />আবার চেষ্টা</Button></div> : comments.length ? comments.map((comment) => <CommentRow key={comment.id} comment={comment} profile={creatorProfiles[comment.user_id]} avatarUrl={avatarUrls[comment.user_id]} />) : <p className="py-5 text-center text-xs text-muted-foreground">এখনো মন্তব্য নেই।</p>}</div>
          <form onSubmit={(event) => { event.preventDefault(); void addComment(); }} className="flex gap-2"><Input value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} maxLength={1200} placeholder="মন্তব্য লিখো" aria-label="Add a comment" disabled={commentSubmitting} /><Button type="submit" size="icon" aria-label="Post comment" disabled={commentSubmitting || !commentDraft.trim()}>{commentSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button></form>
        </DialogContent>
      </Dialog>

      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Share link</DialogTitle><DialogDescription>লিংকটি কপি করে শেয়ার করো।</DialogDescription></DialogHeader><div className="flex gap-2"><Input value={shareUrl} readOnly aria-label="Share link" onFocus={(event) => event.currentTarget.select()} /><Button type="button" size="icon" aria-label="Copy share link" title="Copy link" onClick={() => void copyShareLink()}><Copy className="h-4 w-4" /></Button></div></DialogContent>
      </Dialog>

      <Dialog open={Boolean(activeStory)} onOpenChange={(open) => { if (!open) setActiveStory(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle>{activeStory?.creator?.full_name ?? "SSC Story"}</DialogTitle><DialogDescription>@{activeStory?.creator?.handle ?? "creator"} · ২৪ ঘণ্টার Story</DialogDescription></DialogHeader>
          {activeStory?.signedUrl && (activeStory.media_type === "video" ? <video src={activeStory.signedUrl} controls autoPlay playsInline className="max-h-[58dvh] w-full bg-muted object-contain" /> : <img src={activeStory.signedUrl} alt="SSC Reels Story" className="max-h-[58dvh] w-full bg-muted object-contain" />)}
          {activeStory?.user_id === user.id ? <div className="space-y-2 border-y border-border py-3 text-xs text-muted-foreground"><p className="flex items-center gap-2"><Eye className="h-4 w-4" />{storyViewerCount} জন দেখেছে</p><div className="flex flex-wrap gap-2">{storyViewers.map((id) => <span key={id} className="border border-border px-2 py-1 text-[10px] text-foreground">{creatorProfiles[id]?.full_name ?? id.slice(0, 8)}</span>)}</div></div> : <div className="flex flex-wrap gap-2 border-y border-border py-3">{STORY_REACTIONS.map((reaction) => <Button key={reaction} type="button" variant={storyReaction === reaction ? "default" : "outline"} aria-pressed={storyReaction === reaction} onClick={() => void reactToStory(reaction)} className="h-9 w-11 text-lg">{reaction}</Button>)}<Button type="button" variant="outline" onClick={() => void replyToStory()} className="ml-auto gap-2"><MessageCircle className="h-4 w-4" />Reply</Button></div>}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reportVideo || reportProfile)} onOpenChange={(open) => { if (!open) { setReportVideo(null); setReportProfile(null); } }}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{reportVideo ? "Reel Report" : "Profile Report"}</DialogTitle><DialogDescription>নিরাপত্তা বা Community Guideline সমস্যা সংক্ষেপে লেখো।</DialogDescription></DialogHeader><Textarea value={reportReason} onChange={(event) => setReportReason(event.target.value)} maxLength={500} rows={3} placeholder="কী সমস্যা দেখেছ?" aria-label="Report reason" /><Button type="button" disabled={!reportReason.trim()} onClick={() => void reportCurrentContent()} className="w-full gap-2"><ShieldAlert className="h-4 w-4" />Report পাঠাও</Button></DialogContent>
      </Dialog>

      <Dialog open={profileEditOpen} onOpenChange={setProfileEditOpen}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>SSC Reels Profile</DialogTitle><DialogDescription>তোমার নাম ও Batch SSC Master AI Profile-এর সঙ্গেও হালনাগাদ হবে।</DialogDescription></DialogHeader><div className="space-y-3"><Input value={profileNameDraft} onChange={(event) => setProfileNameDraft(event.target.value)} maxLength={80} placeholder="Full Name" aria-label="Full Name" /><Input value={profileBatchDraft} onChange={(event) => setProfileBatchDraft(event.target.value)} maxLength={20} placeholder="SSC Batch" aria-label="SSC Batch" /><Textarea value={profileBioDraft} onChange={(event) => setProfileBioDraft(event.target.value)} maxLength={160} rows={3} placeholder="Bio" aria-label="Bio" /><Button type="button" onClick={() => void saveProfileEdit()} disabled={saving || !profileNameDraft.trim() || !profileBatchDraft.trim()} className="w-full">{saving ? "সংরক্ষণ হচ্ছে…" : "পরিবর্তন সংরক্ষণ"}</Button></div></DialogContent>
      </Dialog>

      <Dialog open={notificationOpen} onOpenChange={setNotificationOpen}>
        <DialogContent className="max-h-[80dvh] overflow-y-auto sm:max-w-md"><DialogHeader><DialogTitle>Notifications</DialogTitle><DialogDescription>Follow, like, comment ও message-এর আপডেট।</DialogDescription></DialogHeader><div className="divide-y divide-border">{notifications.length ? notifications.map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><Avatar src={avatarUrls[item.actor_id]} name={notificationActors[item.actor_id]?.full_name ?? "SSC"} size="sm" /><div className="min-w-0 flex-1"><p className="text-xs text-foreground"><span className="font-semibold">{notificationActors[item.actor_id]?.full_name ?? "SSC Creator"}</span>{item.kind === "follow" ? " তোমাকে Follow করেছে" : item.kind === "like" ? " তোমার Reel-এ Like দিয়েছে" : item.kind === "comment" ? " তোমার Reel-এ মন্তব্য করেছে" : " তোমাকে message করেছে"}</p><p className="text-[10px] text-muted-foreground">{new Date(item.created_at).toLocaleString("bn-BD")}</p></div>{!item.read_at && <span className="h-2 w-2 rounded-full bg-primary" />}</div>) : <p className="py-8 text-center text-xs text-muted-foreground">এখনো কোনো Notification নেই।</p>}</div></DialogContent>
      </Dialog>
    </AppLayout>
  );
};

const LoadingLine = () => <div className="flex items-center justify-center gap-2 border-y border-border py-10 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Reels আনা হচ্ছে…</div>;

const EmptyState = ({ icon, title, description, action }: { icon: React.ReactNode; title: string; description: string; action: React.ReactNode }) => (
  <div className="flex min-h-56 flex-col items-center justify-center gap-2 border-y border-border px-5 py-8 text-center">
    <span className="text-primary">{icon}</span><h2 className="text-sm font-bold text-foreground">{title}</h2><p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>{action}
  </div>
);

const CommentRow = ({ comment, profile, avatarUrl }: { comment: Database["public"]["Tables"]["reels_comments"]["Row"]; profile: ProfileRow | undefined; avatarUrl: string | null | undefined }) => (
  <div className="flex items-start gap-2"><Avatar src={avatarUrl} name={profile?.full_name ?? "SSC"} size="sm" /><div className="min-w-0 flex-1"><p className="text-[10px] font-bold text-foreground">{profile?.full_name ?? "SSC Creator"} <span className="ml-1 font-normal text-muted-foreground">@{profile?.handle ?? "creator"}</span></p><p className="whitespace-pre-wrap break-words text-xs text-foreground">{comment.body}</p></div><span className="shrink-0 text-[9px] text-muted-foreground">{new Date(comment.created_at).toLocaleDateString("bn-BD", { day: "numeric", month: "short" })}</span></div>
);

export default SscReelsPage;