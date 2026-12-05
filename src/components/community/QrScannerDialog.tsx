import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { CameraOff, LoaderCircle, ScanLine } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { instagramProfileFromQr } from "@/data/communityLinks";

type ScanState = "starting" | "scanning" | "denied" | "unsupported" | "unsupported-qr" | "error";

type DetectorLike = { detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>> };

export default function QrScannerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<ScanState>("starting");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let frame: number | null = null;
    let stopped = false;
    let blurFrame = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const Detector = (window as Window & { BarcodeDetector?: new (o: { formats: string[] }) => DetectorLike }).BarcodeDetector;
    const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;

    const handle = (raw: string) => {
      const profile = instagramProfileFromQr(raw);
      if (profile) {
        stop();
        window.open(profile, "_blank", "noopener,noreferrer");
        onOpenChange(false);
      } else {
        setState("unsupported-qr");
      }
    };
    const scan = async () => {
      if (stopped) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth) {
        try {
          if (detector) {
            const codes = await detector.detect(video);
            if (codes[0]?.rawValue) { handle(codes[0].rawValue); if (stopped) return; }
          } else if (ctx) {
            canvas.width = video.videoWidth; canvas.height = video.videoHeight;
            // Instagram's dotted QR decodes more reliably with a slight blur; alternate plain and blurred frames.
            blurFrame = !blurFrame;
            ctx.filter = blurFrame ? `blur(${Math.max(1, canvas.width / 400)}px)` : "none";
            ctx.drawImage(video, 0, 0);
            ctx.filter = "none";
            const code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
            if (code?.data) { handle(code.data); if (stopped) return; }
          }
        } catch { /* keep scanning */ }
      }
      frame = window.setTimeout(() => void scan(), 250);
    };
    const stop = () => {
      stopped = true;
      if (frame !== null) window.clearTimeout(frame);
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };
    (async () => {
      setState("starting");
      if (!navigator.mediaDevices?.getUserMedia) { setState("unsupported"); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) { stream.getTracks().forEach((track) => track.stop()); return; }
        const video = videoRef.current;
        if (video) { video.srcObject = stream; await video.play().catch(() => undefined); }
        setState("scanning");
        void scan();
      } catch (error) {
        const name = error instanceof DOMException ? error.name : "";
        setState(name === "NotAllowedError" || name === "SecurityError" ? "denied" : name === "NotFoundError" ? "unsupported" : "error");
      }
    })();
    return stop;
  }, [open, attempt, onOpenChange]);

  const message: Record<ScanState, string> = {
    starting: "ক্যামেরার অনুমতি চাওয়া হচ্ছে…",
    scanning: "QR কোডটি ফ্রেমের মাঝে রাখো।",
    denied: "ক্যামেরার অনুমতি দেওয়া হয়নি। ফোন বা browser সেটিংস থেকে অনুমতি দিয়ে আবার চেষ্টা করো।",
    unsupported: "এই ডিভাইসে ক্যামেরা পাওয়া যায়নি।",
    "unsupported-qr": "এটি Instagram প্রোফাইলের QR নয়। Instagram QR স্ক্যান করো।",
    error: "ক্যামেরা চালু করা যায়নি, আবার চেষ্টা করো।",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ScanLine className="h-5 w-5" /> Scan QR</DialogTitle>
          <DialogDescription>Instagram প্রোফাইল QR স্ক্যান করলে প্রোফাইলটি খুলবে।</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-muted">
          <video ref={videoRef} playsInline muted className="h-full w-full object-cover" aria-label="ক্যামেরা স্ক্যানার" />
          {state !== "scanning" && state !== "unsupported-qr" && (
            <div className="absolute inset-0 grid place-items-center bg-background/80 p-4 text-center">
              {state === "starting" ? <LoaderCircle className="h-7 w-7 animate-spin text-muted-foreground" /> : <CameraOff className="h-7 w-7 text-muted-foreground" />}
            </div>
          )}
          {(state === "scanning" || state === "unsupported-qr") && <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-primary" />}
        </div>
        <p role="status" aria-live="polite" className={`text-center text-sm ${state === "scanning" || state === "starting" ? "text-muted-foreground" : "text-destructive"}`}>{message[state]}</p>
        <div className="flex gap-2">
          {(state === "denied" || state === "unsupported" || state === "error") && <Button type="button" variant="outline" className="flex-1" onClick={() => setAttempt((value) => value + 1)}>আবার চেষ্টা</Button>}
          <Button type="button" variant="secondary" className="flex-1" onClick={() => onOpenChange(false)}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
