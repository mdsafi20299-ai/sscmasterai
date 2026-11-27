import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, CameraOff, GraduationCap, LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdmin } from "@/contexts/AdminContext";
import { useAuth } from "@/contexts/AuthContext";

const AdminVerifyPage = () => {
  const navigate = useNavigate();
  const { completeVerification, setMainAppMode } = useAdmin();
  const { signOut } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraUnavailable(true);
      return;
    }
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraReady(true);
      setCameraUnavailable(false);
    } catch {
      setCameraUnavailable(true);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  };

  const continueToAdmin = () => {
    if (!ageConfirmed) {
      setError("চালিয়ে যেতে বয়সের নিশ্চয়তায় টিক দাও।");
      return;
    }
    stopCamera();
    completeVerification();
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="text-center">
          <h1 className="text-lg font-black text-foreground">Admin access check</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Admin access comes from your account permission. This optional camera preview does not identify you or estimate your age.</p>
        </div>

        {cameraReady ? (
          <video ref={videoRef} autoPlay muted playsInline aria-label="Local camera preview" className="aspect-video w-full rounded-lg bg-muted object-cover" />
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-lg bg-muted text-muted-foreground">
            {cameraUnavailable ? <CameraOff className="h-7 w-7" /> : <Camera className="h-7 w-7" />}
          </div>
        )}

        <Button type="button" variant="outline" onClick={cameraReady ? stopCamera : startCamera} className="w-full rounded-lg">
          <Camera className="h-4 w-4" />{cameraReady ? "ক্যামেরা বন্ধ করো" : "ঐচ্ছিক camera preview"}
        </Button>
        <p className="text-[11px] leading-relaxed text-muted-foreground">Preview শুধু এই device-এ থাকে; ছবি তোলা, আপলোড বা সংরক্ষণ করা হয় না। ক্যামেরা ছাড়াও চালিয়ে যেতে পারো।</p>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 text-xs leading-relaxed text-foreground">
          <input type="checkbox" checked={ageConfirmed} onChange={(event) => setAgeConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
          <span>আমি নিশ্চিত করছি যে আমার বয়স ১৮ বছর বা তার বেশি।</span>
        </label>

        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <Button type="button" disabled={!ageConfirmed} onClick={continueToAdmin} className="w-full rounded-lg">
          <GraduationCap className="h-4 w-4" />Admin panel-এ যাও
        </Button>
        <Button type="button" variant="ghost" onClick={() => { setMainAppMode(true); navigate("/"); }} className="w-full rounded-lg">
          Student app খোলো
        </Button>
        <Button type="button" variant="ghost" onClick={signOut} className="w-full rounded-lg text-muted-foreground">
          <LogOut className="h-4 w-4" />Log out
        </Button>
      </div>
    </div>
  );
};

export default AdminVerifyPage;
