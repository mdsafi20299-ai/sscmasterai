import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import appLogo from "@/assets/app-logo.png";
import { HOME_BANNER_SLIDES, type HomeBannerSlide } from "@/data/homeBannerSlides";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { HOME_BANNER_INTERVAL_MS, nextHomeBannerIndex } from "@/lib/homeBannerPlayback";

type DisplaySlide = Omit<HomeBannerSlide, "image" | "artwork"> & {
  id?: string;
  image?: string;
  video?: string;
  ctaText?: string;
  remote?: boolean;
  artwork?: boolean;
};

type BannerMediaResponse = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  video_url: string | null;
  target_url: string | null;
  cta_text: string | null;
};

type HomeAdCarouselProps = {
  onOpen: (route: string, label: string) => void;
};

const playSoftCue = (context: AudioContext) => {
  try {
    if (context.state !== "running") return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = context.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, startAt);
    oscillator.frequency.setValueAtTime(880, startAt + 0.08);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.035, startAt + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.2);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.2);
  } catch {
    // Audio is optional; the banner remains usable if the device blocks it.
  }
};

const HomeAdCarousel = ({ onOpen }: HomeAdCarouselProps) => {
  const { user } = useAuth();
  const [activeIndex, setActiveIndex] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [remoteSlides, setRemoteSlides] = useState<DisplaySlide[]>([]);
  const previousIndex = useRef(activeIndex);
  const audioContext = useRef<AudioContext | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    const loadBanners = async () => {
      const { data, error } = await supabase.functions.invoke<{ banners: BannerMediaResponse[] }>("banner-media", { body: {} });
      if (error || !data) {
        if (active) setRemoteSlides([]);
        return;
      }
      const slides: DisplaySlide[] = data.banners.map((banner) => ({
          id: banner.id,
          title: banner.title,
          kicker: "SSC Master AI · বিজ্ঞাপন",
          description: banner.description,
          image: banner.image_url ?? undefined,
          video: banner.video_url ?? undefined,
          route: banner.target_url ?? "/subscription",
          ctaText: banner.cta_text ?? undefined,
          remote: true,
        }));
      if (active) {
        setRemoteSlides(slides);
        setActiveIndex(0);
      }
    };
    void loadBanners();
    const refresh = window.setInterval(() => { void loadBanners(); }, 45 * 60 * 1000);
    return () => { active = false; window.clearInterval(refresh); };
  }, []);

  const slides = useMemo<DisplaySlide[]>(() => remoteSlides.length ? remoteSlides : HOME_BANNER_SLIDES, [remoteSlides]);
  const slide: DisplaySlide = slides[activeIndex % slides.length] ?? HOME_BANNER_SLIDES[0];
  const fullBleedImage = Boolean(slide.remote || slide.artwork);

  useEffect(() => {
    const timer = window.setInterval(() => setActiveIndex((current) => nextHomeBannerIndex(current, slides.length)), HOME_BANNER_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, slides.length]);

  useEffect(() => {
    const context = audioContext.current;
    if (previousIndex.current !== activeIndex && soundOn && context?.state === "running") playSoftCue(context);
    previousIndex.current = activeIndex;
  }, [activeIndex, soundOn]);

  useEffect(() => {
    if (slide.id && user) void supabase.rpc("record_app_banner_event", { _banner_id: slide.id, _event_type: "impression" });
  }, [slide.id, user?.id]);

  useEffect(() => () => {
    const context = audioContext.current;
    audioContext.current = null;
    if (context && context.state !== "closed") void context.close();
  }, []);

  const toggleSound = () => {
    if (soundOn) {
      setSoundOn(false);
      return;
    }
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    try {
      const context = audioContext.current ?? new AudioContextConstructor();
      audioContext.current = context;
      void context.resume().then(() => {
        setSoundOn(true);
        playSoftCue(context);
      }).catch(() => setSoundOn(false));
    } catch {
      setSoundOn(false);
    }
  };

  const openSlide = () => {
    if (slide.id && user) void supabase.rpc("record_app_banner_event", { _banner_id: slide.id, _event_type: "click" });
    onOpen(slide.route, slide.title);
  };

  const showPreviousSlide = () => setActiveIndex((current) => nextHomeBannerIndex(current, slides.length, -1));
  const showNextSlide = () => setActiveIndex((current) => nextHomeBannerIndex(current, slides.length));

  return (
    <section aria-label="SSC Master AI feature highlights" className="home-ad-canvas relative isolate w-full overflow-hidden rounded-lg border border-border shadow-elevated">
      <div className="relative aspect-[2/1]">
      {fullBleedImage && slide.image && <img src={slide.image} alt={slide.title} className="absolute inset-0 h-full w-full object-contain" loading="lazy" referrerPolicy="no-referrer" />}
      {slide.remote && slide.video && <video src={slide.video} className="absolute inset-0 h-full w-full object-cover" autoPlay loop playsInline muted={!soundOn} aria-label={slide.title} />}
      <div className="absolute inset-0 home-ad-shimmer" aria-hidden="true" />
      <div className="relative z-10 flex h-full flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <img src={appLogo} alt="" className="h-8 w-8 shrink-0 rounded-md" />
            <div className="min-w-0">
              <p className="truncate text-xs font-black bg-background/85 rounded px-1">SSC Master AI</p>
              <p className="text-[9px] opacity-75">{String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label={soundOn ? "শব্দ বন্ধ করো" : "হালকা শব্দ চালু করো"} aria-pressed={soundOn} title={soundOn ? "শব্দ বন্ধ করো" : "হালকা শব্দ চালু করো"} onClick={toggleSound} className="h-8 w-8 shrink-0 rounded-full bg-background/65">
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 items-center gap-3 py-1">
          {!fullBleedImage && slide.image && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.img key={slide.image} src={slide.image} alt={slide.title} initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95 }} transition={{ duration: prefersReducedMotion ? 0 : 0.3 }} className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20" />
            </AnimatePresence>
          )}
          {slide.remote && <AnimatePresence mode="wait" initial={false}>
            <motion.div key={slide.id ?? slide.title} initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: prefersReducedMotion ? 0 : 0.25 }} className={`min-w-0 ${fullBleedImage ? "w-3/5 flex-none max-w-md rounded-md bg-background/80 p-2 backdrop-blur-sm" : "flex-1"}`}>
              <p className="truncate text-[9px] font-bold uppercase">{slide.kicker}</p>
              <h2 className="mt-0.5 line-clamp-2 text-sm font-black leading-tight sm:text-base">{slide.title}</h2>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed opacity-85">{slide.description}</p>
            </motion.div>
          </AnimatePresence>}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label="আগের feature দেখো" title="আগের feature দেখো" onClick={showPreviousSlide} className="h-8 w-8 rounded-full bg-background/65"><ArrowLeft className="h-4 w-4" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="পরের feature দেখো" title="পরের feature দেখো" onClick={showNextSlide} className="h-8 w-8 rounded-full bg-background/65"><ArrowRight className="h-4 w-4" /></Button>
          </div>
          {(slide.ctaText || !slide.remote) && (
            <Button type="button" size="sm" onClick={openSlide} className="h-8 shrink-0 rounded-md px-2.5 text-[10px]">
              {slide.ctaText ?? "খুলে দেখো"} <ArrowRight className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
      </div>
      <div className="border-t border-border bg-card px-3 py-2 text-card-foreground" aria-live="off">
        <h2 className="text-sm font-bold">{slide.title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{slide.description}</p>
      </div>
    </section>
  );
};

export default HomeAdCarousel;