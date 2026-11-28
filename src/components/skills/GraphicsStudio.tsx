import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Circle, Download, ImagePlus, Layers, Loader2, Square, Trash2, Type } from "lucide-react";
import { Canvas, Circle as FabricCircle, FabricImage, Rect, Textbox, type FabricObject } from "fabric";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import {
  attachGraphicsImageUrls,
  emptyGraphicsCanvas,
  GRAPHICS_ASSET_BUCKET,
  GRAPHICS_CANVAS_HEIGHT,
  GRAPHICS_CANVAS_WIDTH,
  GRAPHICS_IMAGE_MAX_BYTES,
  GRAPHICS_IMAGE_TYPES,
  graphicsImagePaths,
  graphicsPngFilename,
  serializeGraphicsCanvas,
} from "@/lib/graphicsCanvas";
import type { SkillDefinition } from "@/data/skillRegistry";

type GraphicsStudioProps = {
  skill: SkillDefinition;
  userId: string | null;
  canvasJson: Json | null;
  legacyText: string;
  legacySecondaryText: string;
  canvasRevision: number;
  projectLoading: boolean;
  onCanvasChange: (canvas: Json) => void;
  onCanvasLoadingChange: (loading: boolean) => void;
};

type LayerItem = { id: string; label: string; object: FabricObject };

const COLOR_OPTIONS = [
  { id: "sky", label: "আকাশি", token: "--primary", swatch: "bg-primary" },
  { id: "deep", label: "গাঢ় নীল", token: "--foreground", swatch: "bg-foreground" },
  { id: "cyan", label: "সায়ান", token: "--skill-cyan", swatch: "bg-skill-cyan" },
] as const;

const tokenColor = (token: string) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return value ? `hsl(${value})` : getComputedStyle(document.body).color;
};

const isJsonRecord = (value: Json): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const objectId = (object: FabricObject) => {
  const value = object.get("studioObjectId");
  return typeof value === "string" ? value : "";
};

const objectLabel = (object: FabricObject, index: number) => {
  const type = (object.type ?? "object").toLowerCase();
  if (type === "textbox" || type === "itext" || type === "text") return `লেখা ${index + 1}`;
  if (type === "image") return `ছবি ${index + 1}`;
  if (type === "circle") return `বৃত্ত ${index + 1}`;
  if (type === "rect") return `আয়তক্ষেত্র ${index + 1}`;
  return `Object ${index + 1}`;
};

const safeFileName = (name: string) => name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-80) || "image";

const GraphicsStudio = ({
  skill,
  userId,
  canvasJson,
  legacyText,
  legacySecondaryText,
  canvasRevision,
  projectLoading,
  onCanvasChange,
  onCanvasLoadingChange,
}: GraphicsStudioProps) => {
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const canvasFrameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const canvasLoadPromiseRef = useRef<Promise<Canvas> | null>(null);
  const isHydratingRef = useRef(false);
  const onCanvasChangeRef = useRef(onCanvasChange);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [loadingCanvas, setLoadingCanvas] = useState(true);
  const [loadedRevision, setLoadedRevision] = useState<number | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedColor, setSelectedColor] = useState<(typeof COLOR_OPTIONS)[number]["id"]>("sky");
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [selectedObjectType, setSelectedObjectType] = useState("");
  const [layers, setLayers] = useState<LayerItem[]>([]);

  onCanvasChangeRef.current = onCanvasChange;

  const refreshLayers = useCallback((canvas: Canvas) => {
    const objects = canvas.getObjects();
    setLayers(objects.map((object, index) => ({
      id: objectId(object) || `layer-${index}`,
      label: objectLabel(object, index),
      object,
    })));
    const active = canvas.getActiveObject();
    setSelectedObjectId(active ? objectId(active) || null : null);
    setSelectedObjectType(active?.type?.toLowerCase() ?? "");
  }, []);

  const publishCanvas = useCallback((canvas: Canvas) => {
    if (isHydratingRef.current) return;
    onCanvasChangeRef.current(serializeGraphicsCanvas(canvas.toObject(["studioObjectId", "assetPath"])));
    refreshLayers(canvas);
  }, [refreshLayers]);

  const publishCanvasRef = useRef(publishCanvas);
  publishCanvasRef.current = publishCanvas;

  useEffect(() => {
    const element = canvasElementRef.current;
    const frame = canvasFrameRef.current;
    if (!element || !frame) return;

    const canvas = new Canvas(element, {
      width: GRAPHICS_CANVAS_WIDTH,
      height: GRAPHICS_CANVAS_HEIGHT,
      backgroundColor: tokenColor("--card"),
      preserveObjectStacking: true,
      selection: true,
      selectionColor: tokenColor("--primary"),
      selectionBorderColor: tokenColor("--primary"),
      cornerColor: tokenColor("--skill-cyan"),
      cornerStrokeColor: tokenColor("--foreground"),
      transparentCorners: false,
    });
    canvasRef.current = canvas;
    canvas.wrapperEl.style.width = "100%";
    canvas.wrapperEl.style.height = "100%";
    canvas.wrapperEl.style.touchAction = "none";
    canvas.setDimensions({ width: "100%", height: "100%" }, { cssOnly: true });
    element.setAttribute("aria-label", `${skill.name} graphics canvas`);

    const changed = () => publishCanvasRef.current(canvas);
    const selectionChanged = () => refreshLayers(canvas);
    canvas.on("object:added", changed);
    canvas.on("object:modified", changed);
    canvas.on("object:removed", changed);
    canvas.on("text:changed", changed);
    canvas.on("selection:created", selectionChanged);
    canvas.on("selection:updated", selectionChanged);
    canvas.on("selection:cleared", selectionChanged);
    setCanvasReady(true);

    return () => {
      canvas.off("object:added", changed);
      canvas.off("object:modified", changed);
      canvas.off("object:removed", changed);
      canvas.off("text:changed", changed);
      canvas.off("selection:created", selectionChanged);
      canvas.off("selection:updated", selectionChanged);
      canvas.off("selection:cleared", selectionChanged);
      canvasRef.current = null;
      void canvas.dispose();
    };
  }, [refreshLayers, skill.name]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || projectLoading) return;
    let cancelled = false;
    let loaded = false;
    const controller = new AbortController();

    const loadProjectCanvas = async () => {
      setLoadingCanvas(true);
      onCanvasLoadingChange(true);
      isHydratingRef.current = true;
      try {
        if (canvasLoadPromiseRef.current) {
          await canvasLoadPromiseRef.current.catch(() => undefined);
        }
        if (cancelled) return;
        const source = canvasJson ?? emptyGraphicsCanvas();
        const urls: Record<string, string> = {};
        let failedAssets = false;
        if (userId) {
          const paths = graphicsImagePaths(source, userId);
          const results = await Promise.all(paths.map(async (path) => {
            const { data, error } = await supabase.storage.from(GRAPHICS_ASSET_BUCKET).createSignedUrl(path, 60 * 60);
            return { path, url: error ? null : data?.signedUrl ?? null };
          }));
          results.forEach(({ path, url }) => {
            if (url) urls[path] = url;
            else failedAssets = true;
          });
        }
        if (cancelled) return;
        const hydrated = attachGraphicsImageUrls(source, urls);
        const loadable: Record<string, unknown> = isJsonRecord(hydrated)
          ? hydrated
          : {
            version: "6.9.1",
            width: GRAPHICS_CANVAS_WIDTH,
            height: GRAPHICS_CANVAS_HEIGHT,
            objects: [],
          };
        const loadPromise = canvas.loadFromJSON(loadable, undefined, { signal: controller.signal });
        canvasLoadPromiseRef.current = loadPromise;
        try {
          await loadPromise;
        } finally {
          if (canvasLoadPromiseRef.current === loadPromise) canvasLoadPromiseRef.current = null;
        }
        if (cancelled) return;

        canvas.getObjects().forEach((object) => {
          if (!objectId(object)) object.set("studioObjectId", crypto.randomUUID());
        });

        if (canvas.getObjects().length === 0) {
          const defaultFill = tokenColor("--foreground");
          if (legacyText.trim()) {
            const title = new Textbox(legacyText.trim(), {
              left: 100,
              top: 150,
              width: 880,
              fontSize: 64,
              fontFamily: "Noto Sans Bengali, sans-serif",
              fill: defaultFill,
              fontWeight: "bold",
            });
            title.set("studioObjectId", crypto.randomUUID());
            canvas.add(title);
          }
          if (legacySecondaryText.trim()) {
            const subtitle = new Textbox(legacySecondaryText.trim(), {
              left: 100,
              top: 330,
              width: 820,
              fontSize: 32,
              fontFamily: "Noto Sans Bengali, sans-serif",
              fill: tokenColor("--skill-cyan"),
            });
            subtitle.set("studioObjectId", crypto.randomUUID());
            canvas.add(subtitle);
          }
        }
        canvas.requestRenderAll();
        if (failedAssets) toast.error("কিছু সংরক্ষিত ছবি খোলা যায়নি; পরে আবার চেষ্টা করো।");
        loaded = true;
      } catch {
        if (!cancelled) toast.error("Graphics project খোলা যায়নি।");
      } finally {
        if (!cancelled) {
          isHydratingRef.current = false;
          setLoadingCanvas(false);
          if (loaded) {
            setLoadedRevision(canvasRevision);
            onCanvasLoadingChange(false);
            publishCanvasRef.current(canvas);
          } else {
            setLoadedRevision(null);
            onCanvasLoadingChange(true);
          }
        }
      }
    };

    void loadProjectCanvas();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [canvasJson, canvasRevision, legacySecondaryText, legacyText, onCanvasLoadingChange, projectLoading, userId]);

  const addRectangle = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const offset = (canvas.getObjects().length % 7) * 28;
    const color = COLOR_OPTIONS.find((option) => option.id === selectedColor);
    const object = new Rect({
      left: 160 + offset,
      top: 180 + offset,
      width: 420,
      height: 280,
      rx: 18,
      ry: 18,
      fill: tokenColor(color?.token ?? "--primary"),
      stroke: tokenColor("--foreground"),
      strokeWidth: 3,
    });
    object.set("studioObjectId", crypto.randomUUID());
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    publishCanvas(canvas);
  };

  const addCircle = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const offset = (canvas.getObjects().length % 7) * 28;
    const color = COLOR_OPTIONS.find((option) => option.id === selectedColor);
    const object = new FabricCircle({
      left: 300 + offset,
      top: 240 + offset,
      radius: 130,
      fill: tokenColor(color?.token ?? "--skill-cyan"),
      stroke: tokenColor("--foreground"),
      strokeWidth: 3,
    });
    object.set("studioObjectId", crypto.randomUUID());
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    publishCanvas(canvas);
  };

  const addText = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const offset = (canvas.getObjects().length % 7) * 28;
    const object = new Textbox("এখানে লিখো", {
      left: 120 + offset,
      top: 120 + offset,
      width: 840,
      fontSize: 56,
      fontFamily: "Noto Sans Bengali, sans-serif",
      fill: tokenColor("--foreground"),
      fontWeight: "bold",
    });
    object.set("studioObjectId", crypto.randomUUID());
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    publishCanvas(canvas);
  };

  const importImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!GRAPHICS_IMAGE_TYPES.includes(file.type as (typeof GRAPHICS_IMAGE_TYPES)[number])) {
      toast.error("PNG, JPEG বা WebP ছবি বেছে নাও।");
      input.value = "";
      return;
    }
    if (file.size > GRAPHICS_IMAGE_MAX_BYTES) {
      toast.error("ছবিটি ১০ MB-এর মধ্যে হতে হবে।");
      input.value = "";
      return;
    }
    if (!userId) {
      toast.error("ছবি সংরক্ষণ করতে sign in করো।");
      input.value = "";
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      toast.error("Canvas এখনও প্রস্তুত নয়।");
      input.value = "";
      return;
    }
    setUploadingImage(true);
    const assetPath = `${userId}/${skill.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
    try {
      const { error: uploadError } = await supabase.storage.from(GRAPHICS_ASSET_BUCKET).upload(assetPath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { data: signed, error: signedError } = await supabase.storage.from(GRAPHICS_ASSET_BUCKET).createSignedUrl(assetPath, 60 * 60);
      if (signedError || !signed?.signedUrl) throw signedError ?? new Error("Image link unavailable");
      const image = await FabricImage.fromURL(signed.signedUrl, { crossOrigin: "anonymous" });
      const width = Math.max(image.width, 1);
      const height = Math.max(image.height, 1);
      image.scale(Math.min(460 / width, 460 / height, 1));
      image.set({
        left: Math.max(0, (GRAPHICS_CANVAS_WIDTH - image.getScaledWidth()) / 2),
        top: Math.max(0, (GRAPHICS_CANVAS_HEIGHT - image.getScaledHeight()) / 2),
      });
      image.set("assetPath", assetPath);
      image.set("studioObjectId", crypto.randomUUID());
      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();
      publishCanvas(canvas);
      toast.success("ছবি canvas-এ যোগ হয়েছে।");
    } catch {
      await supabase.storage.from(GRAPHICS_ASSET_BUCKET).remove([assetPath]);
      toast.error("ছবি যোগ করা যায়নি; আবার চেষ্টা করো।");
    } finally {
      setUploadingImage(false);
      input.value = "";
    }
  };

  const applyColor = (option: (typeof COLOR_OPTIONS)[number]) => {
    setSelectedColor(option.id);
    const canvas = canvasRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active || active.type.toLowerCase() === "image") return;
    active.set("fill", tokenColor(option.token));
    active.setCoords();
    canvas.requestRenderAll();
    publishCanvas(canvas);
  };

  const selectLayer = (layer: LayerItem) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setActiveObject(layer.object);
    canvas.requestRenderAll();
    refreshLayers(canvas);
  };

  const moveSelectedLayer = (direction: "forward" | "backward") => {
    const canvas = canvasRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    if (direction === "forward") canvas.bringObjectForward(active);
    else canvas.sendObjectBackwards(active);
    canvas.requestRenderAll();
    publishCanvas(canvas);
  };

  const removeSelected = () => {
    const canvas = canvasRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;
    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    publishCanvas(canvas);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = window.document.createElement("a");
      link.href = canvas.toDataURL({ format: "png", multiplier: 1 });
      link.download = graphicsPngFilename(skill.id);
      link.click();
      toast.success("PNG তৈরি হয়েছে।");
    } catch {
      toast.error("PNG export করা যায়নি; ছবির access পরীক্ষা করো।");
    }
  };

  const selectedColorOption = COLOR_OPTIONS.find((option) => option.id === selectedColor);
  const selectedLayerLabel = layers.find((layer) => layer.id === selectedObjectId)?.label;
  const visibleLayers = [...layers].reverse();
  const readyForEditing = canvasReady && !loadingCanvas && !projectLoading && loadedRevision === canvasRevision;

  return (
    <section className="space-y-4" aria-label={`${skill.name} graphics studio`} aria-busy={!readyForEditing}>
      <div className="flex flex-wrap items-center gap-2 border-y border-border py-3">
        <Button type="button" variant="outline" size="icon" title="আয়তক্ষেত্র যোগ করো" aria-label="আয়তক্ষেত্র যোগ করো" onClick={addRectangle} disabled={!readyForEditing}>
          <Square className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" title="বৃত্ত যোগ করো" aria-label="বৃত্ত যোগ করো" onClick={addCircle} disabled={!readyForEditing}>
          <Circle className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" title="লেখা যোগ করো" aria-label="লেখা যোগ করো" onClick={addText} disabled={!readyForEditing}>
          <Type className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" title="ছবি যোগ করো" aria-label="ছবি যোগ করো" onClick={() => imageInputRef.current?.click()} disabled={!readyForEditing || uploadingImage || !userId}>
          {uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        </Button>
        <input ref={imageInputRef} className="sr-only" type="file" accept={GRAPHICS_IMAGE_TYPES.join(",")} aria-label="ছবি ফাইল বেছে নাও" onChange={(event) => void importImage(event)} />
        <span className="mx-1 hidden h-7 w-px bg-border sm:block" aria-hidden="true" />
        <Button type="button" variant="outline" size="icon" title="নির্বাচিত object সামনে নাও" aria-label="নির্বাচিত object সামনে নাও" onClick={() => moveSelectedLayer("forward")} disabled={!readyForEditing || !selectedObjectId}>
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" title="নির্বাচিত object পেছনে নাও" aria-label="নির্বাচিত object পেছনে নাও" onClick={() => moveSelectedLayer("backward")} disabled={!readyForEditing || !selectedObjectId}>
          <ArrowDown className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="icon" title="নির্বাচিত object মুছো" aria-label="নির্বাচিত object মুছো" onClick={removeSelected} disabled={!readyForEditing || !selectedObjectId}>
          <Trash2 className="h-4 w-4" />
        </Button>
        <span className="flex-1" />
        <Button type="button" variant="default" onClick={exportPng} disabled={!readyForEditing} className="gap-2">
          <Download className="h-4 w-4" /> PNG export
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">
          <div ref={canvasFrameRef} className="relative mx-auto aspect-square w-full max-w-[760px] overflow-hidden border border-border bg-card">
            <canvas ref={canvasElementRef} className="absolute inset-0 h-full w-full" />
            {loadingCanvas && <div className="absolute inset-0 z-10 grid place-items-center bg-background/70" role="status" aria-live="polite"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
            {!projectLoading && !loadingCanvas && !readyForEditing && <div className="absolute inset-0 z-10 grid place-items-center bg-background/70 text-sm text-muted-foreground" role="status">Canvas প্রস্তুত নয়।</div>}
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>{GRAPHICS_CANVAS_WIDTH} × {GRAPHICS_CANVAS_HEIGHT}</span>
            <span aria-live="polite">{selectedLayerLabel ? `${selectedLayerLabel} নির্বাচিত` : "কোনো object নির্বাচিত নয়"}</span>
          </div>
        </div>

        <aside className="space-y-5 border-t border-border pt-4 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
          <section aria-label="রঙ বেছে নাও" className="space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">রঙ <span className="text-xs font-normal text-muted-foreground">{selectedColorOption?.label}</span></h2>
            <div className="flex items-center gap-2">
              {COLOR_OPTIONS.map((option) => (
                <Button key={option.id} type="button" variant="ghost" size="icon" aria-label={`${option.label} রঙ`} aria-pressed={selectedColor === option.id} title={option.label} onClick={() => applyColor(option)} disabled={selectedObjectType === "image"} className={`h-9 w-9 rounded-full p-1 ${selectedColor === option.id ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`}>
                  <span className={`block h-6 w-6 rounded-full ${option.swatch}`} />
                </Button>
              ))}
            </div>
          </section>

          <section aria-label="Object layers" className="space-y-2 border-t border-border pt-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground"><Layers className="h-4 w-4 text-primary" /> Layers <span className="text-xs font-normal text-muted-foreground">{layers.length}</span></h2>
            {visibleLayers.length ? (
              <ul className="space-y-1">
                {visibleLayers.map((layer) => (
                  <li key={layer.id}>
                  <Button type="button" variant={selectedObjectId === layer.id ? "secondary" : "ghost"} onClick={() => selectLayer(layer)} disabled={!readyForEditing} className="h-9 w-full justify-start whitespace-normal px-2 text-left text-xs">
                      <span className="min-w-0 flex-1 truncate">{layer.label}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-muted-foreground">এখনও কোনো layer নেই।</p>}
          </section>
        </aside>
      </div>
    </section>
  );
};

export default GraphicsStudio;