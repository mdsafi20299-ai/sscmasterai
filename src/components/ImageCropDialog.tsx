import { useEffect, useRef, useState } from "react";
import { RotateCw, Check, X, ZoomIn } from "lucide-react";

/** Preview + zoom/pan/rotate crop confirmation before an image is attached to chat. */
const VIEW = 260;
const OUT = 900;

type Props = {
  src: string;
  onCancel: () => void;
  onConfirm: (dataUrl: string) => void;
};

const ImageCropDialog = ({ src, onCancel, onConfirm }: Props) => {
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = src;
  }, [src]);

  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setOff({ x: drag.current.ox + (e.clientX - drag.current.x), y: drag.current.oy + (e.clientY - drag.current.y) });
  };
  const onUp = () => { drag.current = null; };

  const confirm = () => {
    if (!img) return onConfirm(src);
    const base = Math.min(VIEW / img.width, VIEW / img.height);
    const k = OUT / VIEW;
    const c = document.createElement("canvas");
    c.width = OUT; c.height = OUT;
    const ctx = c.getContext("2d");
    if (!ctx) return onConfirm(src);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.translate(OUT / 2 + off.x * k, OUT / 2 + off.y * k);
    ctx.rotate((rot * Math.PI) / 180);
    const s = base * zoom * k;
    ctx.drawImage(img, (-img.width * s) / 2, (-img.height * s) / 2, img.width * s, img.height * s);
    onConfirm(c.toDataURL("image/jpeg", 0.9));
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card border border-border shadow-elevated p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-bold text-foreground">🖼️ ছবি প্রিভিউ ও ক্রপ</p>
          <button onClick={onCancel} className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="mx-auto rounded-xl overflow-hidden bg-muted relative touch-none select-none"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        >
          {img && (
            <img
              src={src} alt="crop preview" draggable={false}
              className="absolute left-1/2 top-1/2 max-w-none pointer-events-none"
              style={{
                width: img.width * Math.min(VIEW / img.width, VIEW / img.height),
                transform: `translate(-50%,-50%) translate(${off.x}px,${off.y}px) rotate(${rot}deg) scale(${zoom})`,
              }}
            />
          )}
          <div className="absolute inset-0 border-2 border-primary/60 rounded-xl pointer-events-none" />
        </div>

        <p className="text-[10px] text-muted-foreground text-center mt-2">ছবি টেনে সরাও • জুম/ঘোরাও • তারপর Confirm</p>

        <div className="flex items-center gap-2 mt-3">
          <ZoomIn className="w-4 h-4 text-muted-foreground shrink-0" />
          <input type="range" min={0.5} max={3} step={0.01} value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-primary" />
          <button onClick={() => setRot((r) => (r + 90) % 360)}
            className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <button onClick={onCancel} className="py-2.5 rounded-xl bg-muted text-xs font-bold text-foreground">বাতিল</button>
          <button onClick={confirm}
            className="py-2.5 rounded-xl gradient-primary text-primary-foreground text-xs font-bold flex items-center justify-center gap-1">
            <Check className="w-4 h-4" /> Confirm & Attach
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageCropDialog;
