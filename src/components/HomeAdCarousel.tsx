import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HOME_BANNER_SLIDES, type HomeBannerSlide } from "@/data/homeBannerSlides";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { HOME_BANNER_INTERVAL_MS, nextHomeBannerIndex, orderHomeSlides } from "@/lib/homeBannerPlayback";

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

  // Owner's latest choice: the new feature banners lead, and every active Admin promotion follows them.
  const slides = useMemo<DisplaySlide[]>(() => orderHomeSlides<DisplaySlide>(HOME_BANNER_SLIDES, remoteSlides), [remoteSlides]);
  const slide: DisplaySlide = slides[activeIndex % slides.length] ?? HOME_BANNER_SLIDES[0];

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

  const slideKey = slide.id ?? slide.title;

  return (
    <section aria-label="SSC Master AI feature highlights" className="home-ad-canvas relative isolate w-full overflow-hidden rounded-lg border border-border shadow-elevated max-md:left-1/2 max-md:w-[calc(100vw-12px)] max-md:-translate-x-1/2">
      <div className="home-ad-stage relative aspect-[2/1]">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={slideKey}
            className="absolute inset-0 overflow-hidden"
            style={{ transformStyle: "preserve-3d" }}
            initial={prefersReducedMotion ? false : { opacity: 0, rotateY: -38, z: -140, scale: 0.92 }}
            animate={{ opacity: 1, rotateY: 0, z: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, rotateY: 38, z: -140, scale: 0.92 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            {slide.image && (
              <motion.img
                src={slide.image}
                alt={slide.title}
                data-testid="home-banner-image"
                className="absolute inset-0 h-full w-full object-cover"
                referrerPolicy="no-referrer"
                initial={prefersReducedMotion ? false : { scale: 1.02, x: "1.5%", rotateX: 3 }}
                animate={prefersReducedMotion ? undefined : { scale: 1.12, x: "-1.5%", rotateX: -2 }}
                transition={{ duration: HOME_BANNER_INTERVAL_MS / 1000 + 1, ease: "linear" }}
              />
            )}
            {slide.remote && slide.video && <video src={slide.video} className="absolute inset-0 h-full w-full object-cover" autoPlay loop playsInline muted={!soundOn} aria-label={slide.title} />}
            {!prefersReducedMotion && <motion.div aria-hidden="true" className="home-ad-light-sweep absolute inset-y-0 w-1/3" initial={{ left: "-40%" }} animate={{ left: "120%" }} transition={{ duration: 1.6, delay: 0.5, ease: "easeInOut" }} />}
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-0 home-ad-vignette" aria-hidden="true" />
        {slide.remote && (
          <div className="absolute bottom-12 left-3 z-10 max-w-[60%] rounded-md bg-background/80 p-2 backdrop-blur-sm">
            <p className="truncate text-[9px] font-bold uppercase">{slide.kicker}</p>
            <h2 className="mt-0.5 line-clamp-2 text-sm font-black leading-tight sm:text-base">{slide.title}</h2>
          </div>
        )}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-2">
          <span className="rounded-full bg-background/70 px-2 py-0.5 text-[10px] font-bold tabular-nums text-foreground backdrop-blur-sm">{String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
          <Button type="button" variant="ghost" size="icon" aria-label={soundOn ? "শব্দ বন্ধ করো" : "হালকা শব্দ চালু করো"} aria-pressed={soundOn} title={soundOn ? "শব্দ বন্ধ করো" : "হালকা শব্দ চালু করো"} onClick={toggleSound} className="h-7 w-7 shrink-0 rounded-full bg-background/65">
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </Button>
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 p-2">
          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label="আগের feature দেখো" title="আগের feature দেখো" onClick={showPreviousSlide} className="h-7 w-7 rounded-full bg-background/65"><ArrowLeft className="h-3.5 w-3.5" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="পরের feature দেখো" title="পরের feature দেখো" onClick={showNextSlide} className="h-7 w-7 rounded-full bg-background/65"><ArrowRight className="h-3.5 w-3.5" /></Button>
          </div>
          <div className="flex items-center gap-1" aria-hidden="true">
            {slides.map((item, index) => <span key={item.id ?? item.title} className={`h-1.5 rounded-full transition-all duration-300 ${index === activeIndex % slides.length ? "w-4 bg-primary" : "w-1.5 bg-background/70"}`} />)}
          </div>
          {(slide.ctaText || !slide.remote) && (
            <Button type="button" size="sm" onClick={openSlide} className="h-7 shrink-0 rounded-full px-2.5 text-[10px]">
              {slide.ctaText ?? "খুলে দেখো"} <ArrowRight className="h-3 w-3" />
            </Button>
          )}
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