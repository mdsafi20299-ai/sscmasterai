import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/** Local-only input check: no recording, transcription, AI request or upload. */
export default function MicrophoneCheck({ disabled = false }: { disabled?: boolean }) {
  const [status, setStatus] = useState("মাইক পরীক্ষা করলে কোনো অডিও সংরক্ষণ বা পাঠানো হবে না।");
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState(false);
  const [level, setLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const frameRef = useRef<number | null>(null);
  const generation = useRef(0);
  const mounted = useRef(true);

  const release = () => {
    generation.current += 1;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (audioRef.current) void audioRef.current.close().catch(() => undefined);
    audioRef.current = null;
  };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; release(); };
  }, []);

  useEffect(() => {
    if (!disabled) return;
    release();
    setActive(false);
    setPending(false);
    setLevel(0);
  }, [disabled]);

  const start = async () => {
    if (pending || active || disabled) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("মাইক পাওয়া যায়নি। ফোনের Chrome বা Safari-তে নিরাপদ HTTPS ঠিকানা খুলে চেষ্টা করো।");
      return;
    }
    const run = ++generation.current;
    setPending(true);
    setStatus("মাইক্রোফোন ব্যবহারের অনুমতি দাও।");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current || run !== generation.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setActive(true);
      setStatus("এখন কথা বলো। শব্দের মাত্রা বাড়লে মাইক শব্দ পাচ্ছে।");
      if (typeof window.AudioContext !== "function") {
        setStatus("মাইকের অনুমতি মিলেছে, তবে এই ব্রাউজারে শব্দের মাত্রা মাপা যাচ্ছে না।");
        return;
      }
      const context = new AudioContext();
      audioRef.current = context;
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      await context.resume();
      if (!mounted.current || run !== generation.current) return;
      const samples = new Uint8Array(analyser.fftSize);
      const measure = () => {
        if (!mounted.current || run !== generation.current) return;
        analyser.getByteTimeDomainData(samples);
        const power = samples.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / samples.length;
        setLevel(Math.min(100, Math.round(Math.sqrt(power) * 300)));
        frameRef.current = requestAnimationFrame(measure);
      };
      measure();
    } catch (error) {
      if (!mounted.current || run !== generation.current) return;
      release();
      setActive(false);
      setPending(false);
      const name = error instanceof DOMException ? error.name : "";
      setStatus(name === "NotAllowedError"
        ? "মাইকের অনুমতি বন্ধ। ব্রাউজারের সাইট সেটিংস এবং ফোনের অ্যাপ অনুমতিতে Microphone চালু করে আবার চেষ্টা করো।"
        : name === "NotFoundError"
          ? "মাইক্রোফোন পাওয়া যায়নি। ফোনে মাইক যুক্ত আছে কি না যাচাই করো।"
          : "মাইক পরীক্ষা শুরু হয়নি। অন্য কল বা মাইক ব্যবহারকারী অ্যাপ বন্ধ করে আবার চেষ্টা করো।");
    } finally {
      if (mounted.current && run === generation.current) setPending(false);
    }
  };

  return <section aria-label="ফোনের মাইক পরীক্ষা" className="space-y-2 border-t border-border/70 pt-3">
    <p className="text-xs text-muted-foreground">{disabled ? "পরীক্ষার আগে চলমান কথা থামাও ও মাইক মিউট করো।" : "কথা লেখায় রূপান্তর বা AI উত্তর নয়—এটি শুধু ফোনের মাইকের পরীক্ষা।"}</p>
    <Button type="button" variant="outline" className="h-9 w-full" disabled={disabled || pending} onClick={() => {
      if (active) { release(); setActive(false); setLevel(0); setStatus("মাইক পরীক্ষা বন্ধ হয়েছে।"); }
      else void start();
    }}>{active ? "মাইক পরীক্ষা বন্ধ করো" : pending ? "অনুমতির অপেক্ষা…" : "ফোনের মাইক পরীক্ষা করো"}</Button>
    <p role="status" className="text-xs">{status}</p>
    {active && <progress aria-label="মাইকের শব্দের মাত্রা" max={100} value={level} className="h-2 w-full accent-primary" />}
  </section>;
}