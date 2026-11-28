import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import appLogo from "@/assets/app-logo.png";
import { HOME_ICONS } from "@/data/homeIcons";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type DisplaySlide = {
  id?: string;
  title: string;
  kicker: string;
  description: string;
  image?: string;
  video?: string;
  route: string;
  ctaText?: string;
  remote?: boolean;
};

const FALLBACK_SLIDES: DisplaySlide[] = [
  { title: "SSC প্রস্তুতি, আরও সহজ", kicker: "প্রতিদিন একটু এগিয়ে যাও", description: "বই, অনুশীলন আর AI সহায়তা—সব এক জায়গায়।", image: HOME_ICONS.allBooks, route: "/all-books" },
  { title: "নিজেকে যাচাই করো", kicker: "পরীক্ষার আগে প্রস্তুতি", description: "মডেল টেস্ট ও কুইজে নিজের প্রস্তুতি বুঝে নাও।", image: HOME_ICONS.modelTest, route: "/exam" },
  { title: "প্রশ্নে আটকে গেলে", kicker: "সহজ করে বুঝে নাও", description: "পড়াশোনার প্রশ্নে SSC Master AI-এর সাহায্য নাও।", image: HOME_ICONS.askAi, route: "/chat?mode=ask" },
  { title: "নতুন দক্ষতা শিখো", kicker: "ভবিষ্যতের জন্য", description: "ডিজাইন, ওয়েব, ফ্রিল্যান্সিংসহ নানা দক্ষতা অনুশীলন করো।", image: HOME_ICONS.webApp, route: "/skills-hub" },
  { title: "নিজের আইডিয়া তৈরি করো", kicker: "সৃজনশীলতার নতুন পথ", description: "AI Image Create দিয়ে কল্পনাকে ছবিতে রূপ দাও।", image: HOME_ICONS.imageCreate, route: "/image-create" },
  { title: "পড়া আর দক্ষতা—একসাথে", kicker: "SSC Master AI", description: "আজই তোমার শেখার পরের ধাপটি বেছে নাও।", image: HOME_ICONS.performance, route: "/ranking" },
];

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
      const now = new Date().toISOString();
      const { data } = await supabase.from("app_banners")
        .select("id,title,description,image_path,video_path,cta_text,target_url,starts_at,expires_at,display_order")
        .eq("is_active", true)
        .lte("starts_at", now)
        .order("display_order", { ascending: true })
        .limit(8);
      const activeRows = (data ?? []).filter((row) => row.expires_at === null || new Date(row.expires_at) > new Date());
      const slides = await Promise.all(activeRows.map(async (row): Promise<DisplaySlide | null> => {
        const path = row.image_path ?? row.video_path;
        if (!path) return null;
        const { data: signed, error } = await supabase.storage.from("app-banners-public").createSignedUrl(path, 86_400);
        if (error || !signed?.signedUrl) return null;
        return {
          id: row.id,
          title: row.title,
          kicker: "SSC Master AI · বিজ্ঞাপন",
          description: row.description,
          image: row.image_path ? signed.signedUrl : undefined,
          video: row.video_path ? signed.signedUrl : undefined,
          route: row.target_url ?? "/subscription",
          ctaText: row.cta_text ?? undefined,
          remote: true,
        };
      }));
      if (active) {
        setRemoteSlides(slides.filter((slide): slide is DisplaySlide => slide !== null));
        setActiveIndex(0);
      }
    };
    void loadBanners();
    const refresh = window.setInterval(() => { void loadBanners(); }, 45 * 60 * 1000);
    return () => { active = false; window.clearInterval(refresh); };
  }, []);

  const slides = useMemo(() => remoteSlides.length ? remoteSlides : FALLBACK_SLIDES, [remoteSlides]);
  const slide = slides[activeIndex % slides.length] ?? FALLBACK_SLIDES[0];

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => setActiveIndex((current) => (current + 1) % slides.length), 5600);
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

  return (
    <section aria-label="SSC Master AI বিজ্ঞাপন" className="home-ad-canvas relative isolate left-1/2 aspect-square w-screen max-w-[1024px] -translate-x-1/2 overflow-hidden rounded-lg border border-border shadow-elevated">
      {slide.remote && slide.image && <img src={slide.image} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />}
      {slide.remote && slide.video && <video src={slide.video} className="absolute inset-0 h-full w-full object-cover" autoPlay loop playsInline muted={!soundOn} aria-label={slide.title} />}
      {slide.remote && <div className="absolute inset-0 bg-background/55" aria-hidden="true" />}
      <div className="absolute inset-0 home-ad-shimmer" aria-hidden="true" />
      <div className="relative z-10 flex h-full flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <img src={appLogo} alt="" className="h-8 w-8 shrink-0 rounded-md" />
            <div className="min-w-0">
              <p className="truncate text-xs font-black">SSC Master AI</p>
              <p className="text-[9px] opacity-75">{String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label={soundOn ? "শব্দ বন্ধ করো" : "হালকা শব্দ চালু করো"} aria-pressed={soundOn} title={soundOn ? "শব্দ বন্ধ করো" : "হালকা শব্দ চালু করো"} onClick={toggleSound} className="h-8 w-8 shrink-0 rounded-full bg-background/65">
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 items-center gap-3 py-1">
          {!slide.remote && slide.image && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.img key={slide.image} src={slide.image} alt={slide.title} initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95 }} transition={{ duration: prefersReducedMotion ? 0 : 0.3 }} className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20" />
            </AnimatePresence>
          )}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={slide.id ?? slide.title} initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: prefersReducedMotion ? 0 : 0.25 }} className={`min-w-0 flex-1 ${slide.remote ? "rounded-md bg-background/75 p-2 backdrop-blur-sm" : ""}`}>
              <p className="truncate text-[9px] font-bold uppercase">{slide.kicker}</p>
              <h2 className="mt-0.5 line-clamp-2 text-sm font-black leading-tight sm:text-base">{slide.title}</h2>
              <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed opacity-85">{slide.description}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1" aria-label={`${activeIndex + 1} of ${slides.length}`}>
            {slides.map((item, index) => (
              <Button key={item.id ?? item.title} type="button" variant="ghost" size="icon" aria-label={`${index + 1} নম্বর বিজ্ঞাপন দেখো`} aria-current={activeIndex === index ? "true" : undefined} onClick={() => setActiveIndex(index)} className={`h-6 w-4 min-w-0 rounded-full p-0 ${activeIndex === index ? "bg-primary" : "bg-foreground/30"}`} />
            ))}
          </div>
          {(slide.ctaText || !slide.remote) && (
            <Button type="button" size="sm" onClick={openSlide} className="h-8 shrink-0 rounded-md px-2.5 text-[10px]">
              {slide.ctaText ?? "খুলে দেখো"} <ArrowRight className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};

export default HomeAdCarousel;