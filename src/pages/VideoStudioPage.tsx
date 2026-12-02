import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, AudioLines, Captions, Clapperboard, Download, FileImage, FileVideo, Film, Layers3, Loader2, Maximize, Music2, Redo2, Save, Scissors, Sparkles, Text, Trash2, Undo2, Upload, WandSparkles } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { getSkillById, skillPath } from "@/data/skillRegistry";
import { loadSkillProjects, saveSkillProject, type SkillProjectDocument } from "@/lib/skillWorkspace";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

type MediaKind = "video" | "audio" | "image";
type TrackName = "video" | "audio" | "image";
type MediaAsset = { id: string; path: string | null; name: string; mimeType: string; kind: MediaKind; duration: number | null; url: string };
type TimelineClip = { id: string; assetId: string; track: TrackName; start: number; trimIn: number; trimOut: number };
type ProjectState = {
  title: string;
  aspect: "16:9" | "9:16" | "1:1" | "4:5";
  resolution: 480 | 720 | 1080;
  frameRate: 24 | 30;
  media: MediaAsset[];
  clips: TimelineClip[];
  selectedClipId: string | null;
  selectedVideoId: string | null;
  selectedAudioId: string | null;
  selectedImageId: string | null;
  overlayText: string;
  brightness: number;
  contrast: number;
  saturation: number;
  playbackSpeed: number;
  audioVolume: number;
};

type StoredMediaAsset = Omit<MediaAsset, "url">;
type StoredProject = Omit<ProjectState, "media"> & { media: StoredMediaAsset[] };

const DEFAULT_PROJECT: ProjectState = {
  title: "নতুন ভিডিও প্রকল্প", aspect: "16:9", resolution: 720, frameRate: 30, media: [], clips: [],
  selectedClipId: null, selectedVideoId: null, selectedAudioId: null, selectedImageId: null, overlayText: "",
  brightness: 100, contrast: 100, saturation: 100, playbackSpeed: 1, audioVolume: 100,
};

const ASPECT_SIZE: Record<ProjectState["aspect"], [number, number]> = {
  "16:9": [16, 9], "9:16": [9, 16], "1:1": [1, 1], "4:5": [4, 5],
};

const isRecord = (value: Json): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const numberValue = (value: Json | undefined, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const textValue = (value: Json | undefined, fallback = "") => typeof value === "string" ? value : fallback;

const recordFromProject = (value: Json): StoredProject | null => {
  if (!isRecord(value) || !isRecord(value.videoStudio)) return null;
  const saved = value.videoStudio;
  const media: StoredMediaAsset[] = Array.isArray(saved.media) ? saved.media.flatMap((entry) => {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.name !== "string" || typeof entry.mimeType !== "string" || typeof entry.kind !== "string") return [];
    if (!(entry.kind === "video" || entry.kind === "audio" || entry.kind === "image")) return [];
    return [{ id: entry.id, path: typeof entry.path === "string" ? entry.path : null, name: entry.name, mimeType: entry.mimeType, kind: entry.kind, duration: numberValue(entry.duration, 0) || null }];
  }) : [];
  const clips: TimelineClip[] = Array.isArray(saved.clips) ? saved.clips.flatMap((entry) => {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.assetId !== "string") return [];
    const track = entry.track;
    if (!(track === "video" || track === "audio" || track === "image")) return [];
    return [{ id: entry.id, assetId: entry.assetId, track, start: numberValue(entry.start, 0), trimIn: numberValue(entry.trimIn, 0), trimOut: numberValue(entry.trimOut, 0) }];
  }) : [];
  const aspect = saved.aspect;
  const resolution = numberValue(saved.resolution, 720);
  const frameRate = numberValue(saved.frameRate, 30);
  return {
    title: textValue(saved.title, "নতুন ভিডিও প্রকল্প"),
    aspect: aspect === "9:16" || aspect === "1:1" || aspect === "4:5" ? aspect : "16:9",
    resolution: resolution === 480 || resolution === 1080 ? resolution : 720,
    frameRate: frameRate === 24 ? 24 : 30,
    media,
    clips,
    selectedClipId: textValue(saved.selectedClipId) || null,
    selectedVideoId: textValue(saved.selectedVideoId) || null,
    selectedAudioId: textValue(saved.selectedAudioId) || null,
    selectedImageId: textValue(saved.selectedImageId) || null,
    overlayText: textValue(saved.overlayText),
    brightness: numberValue(saved.brightness, 100),
    contrast: numberValue(saved.contrast, 100),
    saturation: numberValue(saved.saturation, 100),
    playbackSpeed: numberValue(saved.playbackSpeed, 1),
    audioVolume: numberValue(saved.audioVolume, 100),
  };
};

const safeFilename = (name: string) => name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 100) || "media";

const VideoStudioPage = () => {
  const { skillId } = useParams();
  const skill = getSkillById(skillId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const projectIdRef = useRef<string | null>(null);
  const projectRef = useRef<ProjectState>(DEFAULT_PROJECT);
  const draftFolder = useRef(crypto.randomUUID());
  const [project, setProject] = useState<ProjectState>(DEFAULT_PROJECT);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Array<{ id: string; title: string }>>([]);
  const [activePanel, setActivePanel] = useState("Media");
  const [playhead, setPlayhead] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [textDraft, setTextDraft] = useState("");
  const [past, setPast] = useState<ProjectState[]>([]);
  const [future, setFuture] = useState<ProjectState[]>([]);
  const [localError, setLocalError] = useState("");

  useEffect(() => { projectRef.current = project; }, [project]);
  useEffect(() => { projectIdRef.current = projectId; }, [projectId]);

  const commit = (updater: (current: ProjectState) => ProjectState) => {
    const current = projectRef.current;
    const next = updater(current);
    setPast((items) => [...items.slice(-29), current]);
    setFuture([]);
    projectRef.current = next;
    setProject(next);
  };

  const activeVideo = project.media.find((item) => item.id === project.selectedVideoId && item.kind === "video") ?? null;
  const activeAudio = project.media.find((item) => item.id === project.selectedAudioId && item.kind === "audio") ?? null;
  const activeImage = project.media.find((item) => item.id === project.selectedImageId && item.kind === "image") ?? null;
  const selectedClip = project.clips.find((clip) => clip.id === project.selectedClipId) ?? null;
  const previewAspect = ASPECT_SIZE[project.aspect];

  const storeProject = useCallback(async (quiet = false) => {
    if (!user || !skill) {
      if (!quiet) toast({ title: "সংরক্ষণ করতে sign in করো", description: "Media এই device-এ preview ও export করা যাবে।" });
      return;
    }
    const current = projectRef.current;
    setSaving(true);
    try {
      const { media, ...rest } = current;
      const savedState: StoredProject = { ...rest, media: media.map(({ url: _url, ...asset }) => asset) };
      const document: SkillProjectDocument = {
        title: current.title.trim() || "নতুন ভিডিও প্রকল্প", brief: "Video editing project", content: "", secondaryContent: "",
        checklist: [], settings: {}, videoStudio: JSON.parse(JSON.stringify(savedState)) as Json,
      };
      const saved = await saveSkillProject(user.id, skill.id, "video-editor", projectIdRef.current, document);
      projectIdRef.current = saved.id;
      setProjectId(saved.id);
      setProjects((rows) => [{ id: saved.id, title: saved.title }, ...rows.filter((row) => row.id !== saved.id)]);
      if (!quiet) toast({ title: "প্রকল্প সংরক্ষিত", description: "প্রকল্প ও timeline তোমার account-এ রাখা হয়েছে।" });
    } catch {
      if (!quiet) toast({ title: "সংরক্ষণ হয়নি", description: "সংযোগ পরীক্ষা করে আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }, [skill, toast, user]);

  useEffect(() => {
    if (!user || loading || project.media.length === 0 || !project.media.some((asset) => asset.path)) return;
    const timer = window.setTimeout(() => { void storeProject(true); }, 1400);
    return () => window.clearTimeout(timer);
  }, [loading, project, storeProject, user]);

  useEffect(() => {
    if (!skill) {
      navigate("/skills-hub", { replace: true });
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const rows = await loadSkillProjects(user.id, skill.id);
        if (!active) return;
        setProjects(rows.map(({ id, title }) => ({ id, title })));
        const recent = rows.find((row) => row.workspace_type === "video-editor" && recordFromProject(row.project_data));
        if (!recent) return;
        const stored = recordFromProject(recent.project_data);
        if (!stored) return;
        const hydratedMedia = await Promise.all(stored.media.map(async (asset): Promise<MediaAsset> => {
          if (!asset.path) return { ...asset, url: "" };
          const { data, error } = await supabase.storage.from("skill-video-media").createSignedUrl(asset.path, 3600);
          return { ...asset, url: error ? "" : data.signedUrl };
        }));
        if (!active) return;
        const restored: ProjectState = { ...stored, media: hydratedMedia };
        projectIdRef.current = recent.id;
        setProjectId(recent.id);
        projectRef.current = restored;
        setProject(restored);
      } catch {
        if (active) toast({ title: "প্রকল্প লোড হয়নি", variant: "destructive" });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [navigate, skill, toast, user]);

  const importMedia = async (files: FileList | null) => {
    if (!files?.length) return;
    setLocalError("");
    const added: MediaAsset[] = [];
    for (const file of Array.from(files)) {
      if (file.size > 100 * 1024 * 1024) {
        setLocalError(`${file.name}: সর্বোচ্চ ১০০ MB media যোগ করা যাবে।`);
        continue;
      }
      const kind: MediaKind | null = file.type.startsWith("video/") ? "video" : file.type.startsWith("audio/") ? "audio" : file.type.startsWith("image/") ? "image" : null;
      if (!kind) {
        setLocalError(`${file.name}: এই file type সমর্থিত নয়।`);
        continue;
      }
      const id = crypto.randomUUID();
      let path: string | null = null;
      let url = URL.createObjectURL(file);
      if (user) {
        path = `${user.id}/${draftFolder.current}/${id}-${safeFilename(file.name)}`;
        const { error: uploadError } = await supabase.storage.from("skill-video-media").upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) {
          setLocalError(`${file.name}: private storage-এ আপলোড হয়নি।`);
          URL.revokeObjectURL(url);
          continue;
        }
        const { data, error: signedError } = await supabase.storage.from("skill-video-media").createSignedUrl(path, 3600);
        if (signedError) {
          setLocalError(`${file.name}: preview link তৈরি হয়নি।`);
          URL.revokeObjectURL(url);
          continue;
        }
        URL.revokeObjectURL(url);
        url = data.signedUrl;
      }
      const asset: MediaAsset = { id, path, url, name: file.name, mimeType: file.type, kind, duration: null };
      added.push(asset);
      if (kind === "video") {
        const clip: TimelineClip = { id: crypto.randomUUID(), assetId: id, track: "video", start: 0, trimIn: 0, trimOut: 0 };
        commit((current) => ({ ...current, media: [...current.media, asset], clips: [...current.clips, clip], selectedClipId: clip.id, selectedVideoId: id }));
      } else {
        const track: TrackName = kind === "audio" ? "audio" : "image";
        const clip: TimelineClip = { id: crypto.randomUUID(), assetId: id, track, start: 0, trimIn: 0, trimOut: 0 };
        commit((current) => ({ ...current, media: [...current.media, asset], clips: [...current.clips, clip], selectedClipId: clip.id, ...(kind === "audio" ? { selectedAudioId: id } : {}), ...(kind === "image" ? { selectedImageId: id } : {}) }));
      }
    }
    if (added.length && !user) toast({ title: "Media preview-তে যোগ হয়েছে", description: "Guest mode-এ file cloud-এ রাখা হয়নি।" });
  };

  const removeMediaAsset = async (asset: MediaAsset) => {
    if (asset.path) {
      const { error } = await supabase.storage.from("skill-video-media").remove([asset.path]);
      if (error) {
        toast({ title: "Media সরানো যায়নি", description: "Private storage থেকে file delete হয়নি।", variant: "destructive" });
        return;
      }
    } else if (asset.url.startsWith("blob:")) {
      URL.revokeObjectURL(asset.url);
    }
    commit((current) => ({
      ...current,
      media: current.media.filter((item) => item.id !== asset.id),
      clips: current.clips.filter((clip) => clip.assetId !== asset.id),
      selectedVideoId: current.selectedVideoId === asset.id ? null : current.selectedVideoId,
      selectedAudioId: current.selectedAudioId === asset.id ? null : current.selectedAudioId,
      selectedImageId: current.selectedImageId === asset.id ? null : current.selectedImageId,
      selectedClipId: current.clips.find((clip) => clip.assetId !== asset.id)?.id ?? null,
    }));
  };

  const updateMediaDuration = (assetId: string, value: number) => {
    if (!Number.isFinite(value) || value <= 0) return;
    const length = Math.min(value, 24 * 60 * 60);
    commit((current) => ({
      ...current,
      media: current.media.map((asset) => asset.id === assetId ? { ...asset, duration: length } : asset),
      clips: current.clips.map((clip) => clip.assetId === assetId && clip.trimOut === 0 ? { ...clip, trimOut: length } : clip),
    }));
    if (assetId === projectRef.current.selectedVideoId) setDuration(length);
  };

  const undo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast((items) => items.slice(0, -1));
    setFuture((items) => [...items, projectRef.current]);
    projectRef.current = previous;
    setProject(previous);
  };
  const redo = () => {
    const next = future[future.length - 1];
    if (!next) return;
    setFuture((items) => items.slice(0, -1));
    setPast((items) => [...items, projectRef.current]);
    projectRef.current = next;
    setProject(next);
  };

  const splitAtPlayhead = () => {
    if (!selectedClip || selectedClip.track !== "video" || playhead <= selectedClip.trimIn || playhead >= selectedClip.trimOut) {
      toast({ title: "Split করা যায়নি", description: "একটি video clip বেছে playhead-কে clip-এর মাঝখানে রাখো।" });
      return;
    }
    const second: TimelineClip = { ...selectedClip, id: crypto.randomUUID(), start: playhead, trimIn: playhead };
    const first = { ...selectedClip, trimOut: playhead };
    commit((current) => ({ ...current, clips: current.clips.flatMap((clip) => clip.id === selectedClip.id ? [first, second] : [clip]), selectedClipId: second.id }));
  };

  const editSelectedClip = (action: "duplicate" | "delete") => {
    if (!selectedClip) return;
    if (action === "duplicate") {
      const duplicated = { ...selectedClip, id: crypto.randomUUID(), start: selectedClip.start + Math.max(0.25, selectedClip.trimOut - selectedClip.trimIn) };
      commit((current) => ({ ...current, clips: [...current.clips, duplicated], selectedClipId: duplicated.id }));
      return;
    }
    commit((current) => ({ ...current, clips: current.clips.filter((clip) => clip.id !== selectedClip.id), selectedClipId: null }));
  };

  const mergeVideoClips = () => {
    const videoClips = project.clips.filter((clip) => clip.track === "video" && clip.assetId === activeVideo?.id).sort((a, b) => a.start - b.start);
    if (videoClips.length < 2) {
      toast({ title: "Merge করার জন্য একই source-এর অন্তত দুইটি clip লাগবে" });
      return;
    }
    const first = videoClips[0];
    const last = videoClips[videoClips.length - 1];
    if (!first || !last) return;
    const merged = { ...first, trimIn: Math.min(...videoClips.map((clip) => clip.trimIn)), trimOut: Math.max(...videoClips.map((clip) => clip.trimOut)), start: Math.min(...videoClips.map((clip) => clip.start)) };
    const ids = new Set(videoClips.map((clip) => clip.id));
    commit((current) => ({ ...current, clips: [...current.clips.filter((clip) => !ids.has(clip.id)), merged], selectedClipId: merged.id }));
  };

  useEffect(() => {
    if (selectedClip?.track !== "video" || !videoRef.current) return;
    const clip = selectedClip;
    const video = videoRef.current;
    const seek = () => { if (Math.abs(video.currentTime - clip.trimIn) > 0.1) video.currentTime = clip.trimIn; };
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) seek();
    else video.addEventListener("loadedmetadata", seek, { once: true });
    return () => video.removeEventListener("loadedmetadata", seek);
  }, [selectedClip?.id, activeVideo?.url]);

  const markTrimPoint = (edge: "in" | "out") => {
    const video = videoRef.current;
    if (!video || !selectedClip) return;
    commit((current) => ({
      ...current,
      clips: current.clips.map((clip) => {
        if (clip.id !== current.selectedClipId) return clip;
        return edge === "in"
          ? { ...clip, trimIn: Math.min(video.currentTime, clip.trimOut - 0.05) }
          : { ...clip, trimOut: Math.max(video.currentTime, clip.trimIn + 0.05) };
      }),
    }));
  };

  const applyText = () => {
    commit((current) => ({ ...current, overlayText: textDraft.trim() }));
  };

  const selectProject = async (id: string) => {
    const row = await loadSkillProjects(user?.id ?? "", skill?.id ?? "").then((rows) => rows.find((item) => item.id === id));
    if (!row) return;
    const stored = recordFromProject(row.project_data);
    if (!stored) return;
    const media = await Promise.all(stored.media.map(async (asset): Promise<MediaAsset> => {
      if (!asset.path) return { ...asset, url: "" };
      const { data, error } = await supabase.storage.from("skill-video-media").createSignedUrl(asset.path, 3600);
      return { ...asset, url: error ? "" : data.signedUrl };
    }));
    const restored = { ...stored, media };
    projectIdRef.current = row.id;
    setProjectId(row.id);
    projectRef.current = restored;
    setProject(restored);
    setPast([]);
    setFuture([]);
  };

  const exportVideo = async () => {
    if (!activeVideo || !videoRef.current) {
      toast({ title: "Export-এর জন্য video যোগ করো", variant: "destructive" });
      return;
    }
    const videoSegments = project.clips.filter((clip) => clip.track === "video" && clip.assetId === activeVideo.id).sort((a, b) => a.start - b.start);
    if (!videoSegments.length) {
      toast({ title: "Selected video-এর timeline clip নেই", variant: "destructive" });
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      toast({ title: "এই browser-এ export সমর্থিত নয়", description: "MediaRecorder-সহ আধুনিক browser ব্যবহার করো।", variant: "destructive" });
      return;
    }
    const mimeType = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((item) => MediaRecorder.isTypeSupported(item));
    if (!mimeType) {
      toast({ title: "এই browser-এ supported video format নেই", variant: "destructive" });
      return;
    }
    const sourceVideo = document.createElement("video");
    sourceVideo.crossOrigin = "anonymous";
    sourceVideo.src = activeVideo.url;
    sourceVideo.playsInline = true;
    sourceVideo.preload = "auto";
    setExporting(true);
    setExportProgress(0);
    let activeRecorder: MediaRecorder | null = null;
    let activeAudioContext: AudioContext | null = null;
    let activeAudioElement: HTMLAudioElement | null = null;
    let activeOutputStream: MediaStream | null = null;
    let activeAnimationFrame: number | null = null;
    try {
      await new Promise<void>((resolve, reject) => {
        sourceVideo.onloadedmetadata = () => resolve();
        sourceVideo.onerror = () => reject(new Error("video_load_failed"));
      });
      const startAt = Math.max(0, videoSegments[0]?.trimIn ?? 0);
      const totalDuration = videoSegments.reduce((sum, clip) => sum + Math.max(0, Math.min(sourceVideo.duration, clip.trimOut || sourceVideo.duration) - clip.trimIn), 0);
      if (!(totalDuration > 0)) throw new Error("invalid_video_range");
      let imageElement: HTMLImageElement | null = null;
      if (activeImage?.url) {
        imageElement = new Image();
        imageElement.crossOrigin = "anonymous";
        imageElement.src = activeImage.url;
        await new Promise<void>((resolve, reject) => {
          if (imageElement?.complete && imageElement.naturalWidth > 0) { resolve(); return; }
          if (!imageElement) { reject(new Error("image_load_failed")); return; }
          imageElement.onload = () => resolve();
          imageElement.onerror = () => reject(new Error("image_load_failed"));
        });
      }
      const [ratioWidth, ratioHeight] = ASPECT_SIZE[project.aspect];
      const height = project.resolution;
      const width = Math.round(height * ratioWidth / ratioHeight);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("canvas_unavailable");
      const canvasStream = canvas.captureStream(project.frameRate);
      const outputStream = new MediaStream(canvasStream.getVideoTracks());
      activeOutputStream = outputStream;
      const capturable = sourceVideo as HTMLVideoElement & { captureStream?: () => MediaStream };
      const sourceStream = typeof capturable.captureStream === "function" ? capturable.captureStream() : null;
      sourceStream?.getAudioTracks().forEach((track) => outputStream.addTrack(track));
      let audioContext: AudioContext | null = null;
      let audioElement: HTMLAudioElement | null = null;
      if (activeAudio?.url) {
        audioContext = new AudioContext();
        activeAudioContext = audioContext;
        audioElement = new Audio(activeAudio.url);
        activeAudioElement = audioElement;
        audioElement.crossOrigin = "anonymous";
        const audioSource = audioContext.createMediaElementSource(audioElement);
        const gain = audioContext.createGain();
        gain.gain.value = Math.max(0, Math.min(1, project.audioVolume / 100));
        audioSource.connect(gain).connect(audioContext.destination);
        const audioTrackDestination = audioContext.createMediaStreamDestination();
        gain.connect(audioTrackDestination);
        audioTrackDestination.stream.getAudioTracks().forEach((track) => outputStream.addTrack(track));
        audioElement.currentTime = Math.min(startAt, Number.isFinite(audioElement.duration) ? audioElement.duration : startAt);
        audioElement.playbackRate = project.playbackSpeed;
      }
      sourceVideo.currentTime = startAt;
      sourceVideo.playbackRate = project.playbackSpeed;
      sourceVideo.volume = activeAudio ? 0 : Math.max(0, Math.min(1, project.audioVolume / 100));
      const mediaRecorder = new MediaRecorder(outputStream, { mimeType });
      activeRecorder = mediaRecorder;
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      const completed = new Promise<void>((resolve, reject) => {
        mediaRecorder.onstop = () => resolve();
        mediaRecorder.onerror = () => reject(new Error("recording_failed"));
      });
      let animationFrame = 0;
      let completedSegmentDuration = 0;
      let segmentIndex = 0;
      const draw = () => {
        context.fillStyle = "hsl(var(--background))";
        context.fillRect(0, 0, canvas.width, canvas.height);
        if (sourceVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          const scale = Math.max(canvas.width / sourceVideo.videoWidth, canvas.height / sourceVideo.videoHeight);
          const drawWidth = sourceVideo.videoWidth * scale;
          const drawHeight = sourceVideo.videoHeight * scale;
          context.save();
          context.filter = `brightness(${project.brightness}%) contrast(${project.contrast}%) saturate(${project.saturation}%)`;
          context.drawImage(sourceVideo, (canvas.width - drawWidth) / 2, (canvas.height - drawHeight) / 2, drawWidth, drawHeight);
          context.restore();
          if (imageElement && imageElement.naturalWidth > 0) {
            const imageScale = Math.min((canvas.width * 0.28) / imageElement.naturalWidth, (canvas.height * 0.28) / imageElement.naturalHeight);
            const imageWidth = imageElement.naturalWidth * imageScale;
            const imageHeight = imageElement.naturalHeight * imageScale;
            context.drawImage(imageElement, canvas.width - imageWidth - 24, 24, imageWidth, imageHeight);
          }
          if (project.overlayText.trim()) {
            context.textAlign = "center";
            context.font = `bold ${Math.max(20, Math.round(height / 18))}px sans-serif`;
            context.lineWidth = Math.max(2, Math.round(height / 180));
            context.strokeStyle = "hsl(var(--background))";
            context.fillStyle = "hsl(var(--primary-foreground))";
            context.strokeText(project.overlayText, canvas.width / 2, canvas.height * 0.88, canvas.width * 0.9);
            context.fillText(project.overlayText, canvas.width / 2, canvas.height * 0.88, canvas.width * 0.9);
          }
        }
        const segment = videoSegments[segmentIndex];
        const segmentProgress = segment ? Math.max(0, sourceVideo.currentTime - segment.trimIn) : 0;
        setExportProgress(Math.min(95, Math.round(((completedSegmentDuration + segmentProgress) / totalDuration) * 100)));
        animationFrame = window.requestAnimationFrame(draw);
        activeAnimationFrame = animationFrame;
      };
      mediaRecorder.start(250);
      animationFrame = window.requestAnimationFrame(draw);
      activeAnimationFrame = animationFrame;
      if (audioElement) await audioElement.play();
      await sourceVideo.play();
      await new Promise<void>((resolve, reject) => {
        const checkEnd = () => {
          const segment = videoSegments[segmentIndex];
          if (!segment) { resolve(); return; }
          const segmentEnd = Math.min(sourceVideo.duration, segment.trimOut || sourceVideo.duration);
          if (sourceVideo.currentTime >= segmentEnd || sourceVideo.ended) {
            completedSegmentDuration += Math.max(0, segmentEnd - segment.trimIn);
            const nextSegment = videoSegments[segmentIndex + 1];
            if (nextSegment) {
              segmentIndex += 1;
              sourceVideo.pause();
              sourceVideo.currentTime = nextSegment.trimIn;
              if (audioElement) audioElement.currentTime = Math.min(nextSegment.trimIn, Number.isFinite(audioElement.duration) ? audioElement.duration : nextSegment.trimIn);
              sourceVideo.addEventListener("seeked", () => {
                void sourceVideo.play();
                if (audioElement) void audioElement.play();
                checkEnd();
              }, { once: true });
              return;
            }
            sourceVideo.pause();
            audioElement?.pause();
            resolve();
            return;
          }
          if (sourceVideo.error) reject(new Error("video_playback_failed"));
          else window.setTimeout(checkEnd, Math.max(50, Math.round(1000 / project.frameRate)));
        };
        checkEnd();
      });
      mediaRecorder.stop();
      await completed;
      window.cancelAnimationFrame(animationFrame);
      activeAnimationFrame = null;
      if (!chunks.length) throw new Error("empty_export");
      const blob = new Blob(chunks, { type: mimeType });
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = `${safeFilename(project.title)}.${mimeType.includes("mp4") ? "mp4" : "webm"}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 2000);
      setExportProgress(100);
      toast({ title: "ভিডিও export সম্পন্ন", description: `বাস্তব ${mimeType.includes("mp4") ? "MP4" : "WebM"} ফাইল তৈরি হয়েছে।` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "export_failed";
      toast({ title: "ভিডিও export হয়নি", description: message === "video_load_failed" ? "ভিডিওটি browser-এ পড়া যায়নি।" : message === "image_load_failed" ? "Overlay image browser-এ পড়া যায়নি।" : "File format, codec বা media source পরীক্ষা করে আবার চেষ্টা করো।", variant: "destructive" });
    } finally {
      if (activeRecorder && activeRecorder.state !== "inactive") activeRecorder.stop();
      if (activeAnimationFrame !== null) window.cancelAnimationFrame(activeAnimationFrame);
      activeAudioElement?.pause();
      activeOutputStream?.getTracks().forEach((track) => track.stop());
      sourceVideo.pause();
      await activeAudioContext?.close().catch(() => undefined);
      setExporting(false);
    }
  };

  const panelItems = ["Media", "Audio", "Text", "Captions", "Stickers", "Effects", "Filters", "Transitions", "Templates", "AI Tools"];
  const templateNames = ["YouTube Intro", "YouTube Shorts", "Educational Video", "Cinematic", "Gaming", "Social Media", "Promotional", "Birthday", "Documentary", "Presentation"];
  const projectOptions = useMemo(() => projects.filter((item) => item.id !== projectId), [projectId, projects]);

  if (!skill) return null;

  return (
    <AppLayout wide>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button type="button" size="icon" variant="ghost" aria-label="Skill-এ ফিরে যাও" onClick={() => navigate(skillPath(skill))}><ArrowLeft className="h-4 w-4" /></Button>
          <Clapperboard className="h-5 w-5 shrink-0 text-primary" />
          <Input aria-label="প্রকল্পের নাম" value={project.title} onChange={(event) => commit((current) => ({ ...current, title: event.target.value }))} className="h-9 w-40 sm:w-64" />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="icon" variant="outline" aria-label="Undo" title="Undo" disabled={!past.length} onClick={undo}><Undo2 className="h-4 w-4" /></Button>
          <Button type="button" size="icon" variant="outline" aria-label="Redo" title="Redo" disabled={!future.length} onClick={redo}><Redo2 className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" onClick={() => void storeProject()} disabled={saving || loading} className="gap-2"><Save className="h-4 w-4" />{saving ? "সংরক্ষণ…" : "Save"}</Button>
          <Button type="button" onClick={() => void exportVideo()} disabled={exporting || !activeVideo} className="gap-2"><Download className="h-4 w-4" />{exporting ? `${exportProgress}%` : "Export"}</Button>
        </div>
      </header>

      <main className="grid min-h-[calc(100vh-11rem)] grid-cols-1 lg:grid-cols-[210px_minmax(0,1fr)]">
        <aside className="border-b border-border p-3 lg:border-b-0 lg:border-r" aria-label="ভিডিও সম্পাদনার tools">
          <nav className="grid grid-cols-5 gap-1 lg:grid-cols-2">
            {panelItems.map((item, index) => {
              const icons = [Film, Music2, Text, Captions, Sparkles, WandSparkles, Layers3, Scissors, FileImage, AudioLines];
              const Icon = icons[index] ?? Film;
              return <Button key={item} type="button" variant={activePanel === item ? "secondary" : "ghost"} onClick={() => setActivePanel(item)} className="h-10 min-w-0 flex-col gap-0.5 px-1 text-[9px] lg:h-9 lg:flex-row lg:justify-start lg:gap-2 lg:px-2 lg:text-xs"><Icon className="h-3.5 w-3.5 shrink-0" />{item}</Button>;
            })}
          </nav>
          <div className="mt-3 space-y-3 border-t border-border pt-3">
            {activePanel === "Media" && <>
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border px-3 py-4 text-xs text-muted-foreground"><Upload className="h-4 w-4" />Media যোগ করো<input type="file" accept="video/*,audio/*,image/*" multiple className="sr-only" onChange={(event) => { void importMedia(event.target.files); event.target.value = ""; }} /></label>
              <div className="space-y-1">{project.media.map((asset) => <div key={asset.id} className="flex min-w-0 items-center gap-1 border-b border-border"><Button type="button" variant="ghost" onClick={() => commit((current) => ({ ...current, ...(asset.kind === "video" ? { selectedVideoId: asset.id } : asset.kind === "audio" ? { selectedAudioId: asset.id } : { selectedImageId: asset.id }), selectedClipId: current.clips.find((clip) => clip.assetId === asset.id)?.id ?? null }))} className="h-auto min-w-0 flex-1 justify-start gap-2 whitespace-normal px-2 py-2 text-left text-[10px]"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted">{asset.kind === "video" ? <FileVideo className="h-4 w-4" /> : asset.kind === "audio" ? <AudioLines className="h-4 w-4" /> : <FileImage className="h-4 w-4" />}</span><span className="min-w-0 truncate">{asset.name}</span></Button><Button type="button" size="icon" variant="ghost" aria-label={`${asset.name} remove`} onClick={() => void removeMediaAsset(asset)} className="h-7 w-7 shrink-0"><Trash2 className="h-3.5 w-3.5" /></Button></div>)}</div>
            </>}
            {activePanel === "Audio" && <>
              <p className="text-[10px] leading-relaxed text-muted-foreground">কেবল তোমার import করা বা ব্যবহারের অনুমতি থাকা audio ব্যবহার করো।</p>
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border px-3 py-4 text-xs text-muted-foreground"><Music2 className="h-4 w-4" />Audio যোগ করো<input type="file" accept="audio/*" className="sr-only" onChange={(event) => { void importMedia(event.target.files); event.target.value = ""; }} /></label>
              {activeAudio?.url && <audio controls src={activeAudio.url} className="w-full" aria-label="Preview audio track" />}
              <label className="block space-y-2 text-[10px] text-muted-foreground">Audio volume · {project.audioVolume}%<Slider min={0} max={100} step={1} value={[project.audioVolume]} onValueChange={([value]) => commit((current) => ({ ...current, audioVolume: value ?? 100 }))} /></label>
            </>}
            {activePanel === "Text" && <>
              <Input value={textDraft} onChange={(event) => setTextDraft(event.target.value)} placeholder="ভিডিওর লেখা" aria-label="ভিডিও overlay লেখা" />
              <Button type="button" onClick={applyText} className="w-full gap-2"><Text className="h-4 w-4" />Preview-তে যোগ করো</Button>
              <p className="text-[10px] text-muted-foreground">লেখাটি preview এবং export-এ দেখা যাবে।</p>
            </>}
            {activePanel === "Effects" || activePanel === "Filters" ? <>
              <label className="block space-y-2 text-[10px] text-muted-foreground">Brightness · {project.brightness}%<Slider min={50} max={150} value={[project.brightness]} onValueChange={([value]) => commit((current) => ({ ...current, brightness: value ?? 100 }))} /></label>
              <label className="block space-y-2 text-[10px] text-muted-foreground">Contrast · {project.contrast}%<Slider min={50} max={150} value={[project.contrast]} onValueChange={([value]) => commit((current) => ({ ...current, contrast: value ?? 100 }))} /></label>
              <label className="block space-y-2 text-[10px] text-muted-foreground">Saturation · {project.saturation}%<Slider min={0} max={200} value={[project.saturation]} onValueChange={([value]) => commit((current) => ({ ...current, saturation: value ?? 100 }))} /></label>
            </> : null}
            {activePanel === "Templates" && <div className="space-y-1">{templateNames.map((name, index) => <Button key={name} type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal px-2 py-2 text-left text-[10px]" onClick={() => commit((current) => ({ ...current, title: current.title === "নতুন ভিডিও প্রকল্প" ? name : current.title, aspect: index === 1 || index === 3 ? "9:16" : current.aspect, overlayText: current.overlayText || name }))}>{name}</Button>)}</div>}
            {activePanel === "AI Tools" && <div className="space-y-2"><p className="text-[10px] leading-relaxed text-muted-foreground">AI পরামর্শ দিতে পারে; তোমার timeline-এ পরিবর্তন নিজে করে না। প্রতিটি AI অনুরোধে ১০ credits / ১টি দৈনিক message লাগে।</p><Button type="button" variant="outline" className="w-full gap-2" onClick={() => navigate(`/chat?mode=ask&q=${encodeURIComponent(`আমার Video Editing project-এ ${project.title || "একটি ভিডিও"} আছে। এটি edit করার জন্য কাট, caption, music ও format-এর একটি বাস্তবসম্মত পরিকল্পনা দাও।`)}`)}><Sparkles className="h-4 w-4" />AI edit plan</Button></div>}
            {["Captions", "Stickers", "Transitions"].includes(activePanel) && <p className="border border-border px-3 py-3 text-[10px] leading-relaxed text-muted-foreground">এই browser editor-এ {activePanel.toLowerCase()} tool এখনো সমর্থিত নয়; কোনো পরিবর্তন করা হয়নি।</p>}
          </div>
          {localError && <p role="alert" className="mt-3 break-words text-[10px] text-destructive">{localError}</p>}
        </aside>

        <section className="flex min-w-0 flex-col">
          <div className="grid min-h-[300px] flex-1 place-items-center bg-muted/40 p-4 sm:min-h-[390px]">
            <div ref={previewRef} className="relative w-full max-w-3xl overflow-hidden border border-border bg-background" style={{ aspectRatio: `${previewAspect[0]} / ${previewAspect[1]}` }}>
              {activeVideo?.url ? <video key={activeVideo.id} ref={videoRef} src={activeVideo.url} controls playsInline onLoadedMetadata={(event) => updateMediaDuration(activeVideo.id, event.currentTarget.duration)} onTimeUpdate={(event) => { setPlayhead(event.currentTarget.currentTime); setDuration(event.currentTarget.duration || 0); }} style={{ filter: `brightness(${project.brightness}%) contrast(${project.contrast}%) saturate(${project.saturation}%)`, width: "100%", height: "100%", objectFit: "cover" }} /> : <div className="grid h-full place-items-center text-center text-xs text-muted-foreground"><div><Clapperboard className="mx-auto mb-2 h-8 w-8 text-primary" />Preview-এর জন্য video import করো</div></div>}
              {activeImage?.url && activeVideo?.url && <img src={activeImage.url} alt="Video overlay" className="pointer-events-none absolute right-3 top-3 max-h-[28%] max-w-[28%] object-contain" />}
              {project.overlayText && activeVideo?.url && <div className="pointer-events-none absolute inset-x-3 bottom-[12%] text-center text-base font-bold text-primary-foreground drop-shadow-lg sm:text-xl">{project.overlayText}</div>}
              <Button type="button" size="icon" variant="outline" aria-label="Fullscreen preview" title="Fullscreen" onClick={() => { void previewRef.current?.requestFullscreen?.(); }} className="absolute right-2 top-2 bg-background/80"><Maximize className="h-4 w-4" /></Button>
            </div>
          </div>

          <div className="border-t border-border p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="outline" disabled={!selectedClip || selectedClip.track !== "video"} onClick={splitAtPlayhead} className="gap-1.5"><Scissors className="h-3.5 w-3.5" />Split</Button>
                <Button type="button" size="sm" variant="outline" disabled={project.clips.filter((clip) => clip.track === "video" && clip.assetId === activeVideo?.id).length < 2} onClick={mergeVideoClips} className="gap-1.5"><Layers3 className="h-3.5 w-3.5" />Merge</Button>
                <Button type="button" size="sm" variant="outline" disabled={!selectedClip} onClick={() => editSelectedClip("duplicate")} className="gap-1.5"><Layers3 className="h-3.5 w-3.5" />Duplicate</Button>
                <Button type="button" size="icon" variant="outline" aria-label="Delete selected clip" disabled={!selectedClip} onClick={() => editSelectedClip("delete")}><Trash2 className="h-4 w-4" /></Button>
                <Button type="button" size="sm" variant="outline" onClick={() => markTrimPoint("in")} disabled={!selectedClip || !videoRef.current} className="gap-1.5">Mark In</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => markTrimPoint("out")} disabled={!selectedClip || !videoRef.current} className="gap-1.5">Mark Out</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Aspect ratio" value={project.aspect} onChange={(event) => commit((current) => ({ ...current, aspect: event.target.value as ProjectState["aspect"] }))} className="h-8 rounded-md border border-border bg-background px-2 text-[10px] text-foreground">
                  {(["16:9", "9:16", "1:1", "4:5"] as const).map((aspect) => <option key={aspect} value={aspect}>{aspect}</option>)}
                </select>
                <select aria-label="Export resolution" value={project.resolution} onChange={(event) => commit((current) => ({ ...current, resolution: Number(event.target.value) as ProjectState["resolution"] }))} className="h-8 rounded-md border border-border bg-background px-2 text-[10px] text-foreground"><option value={480}>480p</option><option value={720}>720p</option><option value={1080}>1080p</option></select>
                <select aria-label="Frame rate" value={project.frameRate} onChange={(event) => commit((current) => ({ ...current, frameRate: Number(event.target.value) as ProjectState["frameRate"] }))} className="h-8 rounded-md border border-border bg-background px-2 text-[10px] text-foreground"><option value={24}>24 FPS</option><option value={30}>30 FPS</option></select>
              </div>
            </div>
            <div className="space-y-2" aria-label="Multi-track timeline">
              {(["video", "audio", "image"] as const).map((track) => <div key={track} className="grid grid-cols-[52px_minmax(0,1fr)] items-stretch gap-2">
                <span className="flex items-center text-[9px] font-semibold uppercase text-muted-foreground">{track}</span>
                <div className="flex min-h-9 min-w-0 items-center gap-1 overflow-x-auto border border-border bg-muted/30 p-1">
                  {project.clips.filter((clip) => clip.track === track).map((clip) => {
                    const asset = project.media.find((item) => item.id === clip.assetId);
                    return <Button key={clip.id} type="button" variant={clip.id === project.selectedClipId ? "secondary" : "outline"} onClick={() => commit((current) => ({ ...current, selectedClipId: clip.id, ...(track === "video" ? { selectedVideoId: clip.assetId } : track === "audio" ? { selectedAudioId: clip.assetId } : { selectedImageId: clip.assetId }) }))} className="h-7 min-w-28 max-w-48 justify-start truncate px-2 text-[9px]">{asset?.name ?? "Clip"} · {Math.max(0, clip.trimOut - clip.trimIn).toFixed(1)}s</Button>;
                  })}
                  {project.clips.every((clip) => clip.track !== track) && <span className="px-2 text-[9px] text-muted-foreground">ফাঁকা track</span>}
                </div>
              </div>)}
            </div>
            {activeVideo?.url && <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-[9px] text-muted-foreground">Playback speed · {project.playbackSpeed.toFixed(2)}×<Slider min={0.5} max={2} step={0.05} value={[project.playbackSpeed]} onValueChange={([value]) => { const speed = value ?? 1; commit((current) => ({ ...current, playbackSpeed: speed })); if (videoRef.current) videoRef.current.playbackRate = speed; }} /></label>
              <div className="flex items-center gap-2 text-[9px] text-muted-foreground"><span>Playhead {playhead.toFixed(1)}s</span><span>/</span><span>{duration.toFixed(1)}s</span>{activeAudio && <span className="truncate">· Audio: {activeAudio.name}</span>}</div>
            </div>}
            {projectOptions.length > 0 && <select aria-label="সংরক্ষিত Video project খোলো" value="" onChange={(event) => { if (event.target.value) void selectProject(event.target.value); }} className="mt-3 h-8 w-full rounded-md border border-border bg-background px-2 text-[10px] text-foreground sm:max-w-sm"><option value="">সংরক্ষিত প্রকল্প খুলুন</option>{projectOptions.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select>}
            {!user && <p className="mt-2 text-[9px] text-muted-foreground">Sign in করলে private media ও project account-এ সংরক্ষিত হবে।</p>}
            <p className="mt-2 text-[9px] leading-relaxed text-muted-foreground">Export browser-এর supported format-এ তৈরি হয়। 1440p/4K, auto captions, transitions এবং একাধিক video source একসঙ্গে export এখনো চালু নয়।</p>
            {exporting && <div role="status" className="mt-2 flex items-center gap-2 text-[10px] text-primary"><Loader2 className="h-3.5 w-3.5 animate-spin" />Export হচ্ছে · {exportProgress}%</div>}
          </div>
        </section>
      </main>
    </AppLayout>
  );
};

export default VideoStudioPage;