import { useEffect, useRef, useState } from "react";
import type { FaceLandmarker, FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, CameraOff, Check, GraduationCap, LoaderCircle, LogOut, ScanFace, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdmin } from "@/contexts/AdminContext";
import { useAuth } from "@/contexts/AuthContext";
import faceLandmarkerAsset from "@/assets/face-landmarker.asset.json";
import {
  ADMIN_LIVENESS_STEP_IDS,
  faceObservationFromLandmarks,
  isAdminLivenessStepSatisfied,
  isValidSelfDeclaredAdminAge,
  MIN_SUPER_ADMIN_AGE,
  type AdminLivenessStepId,
} from "@/lib/adminVerificationRules";
import { supabase } from "@/integrations/supabase/client";

type VerificationStage = "face" | "age" | "super-admin";

const MEDIAPIPE_WASM_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm";
const REQUIRED_MATCH_FRAMES = 5;

const instructionForStep = (step: AdminLivenessStepId | undefined) => {
  switch (step) {
    case "center": return "সোজা ক্যামেরার দিকে তাকান";
    case "right": return "preview-এর ডানদিকে মুখ সরান";
    case "left": return "preview-এর বামদিকে মুখ সরান";
    case "up": return "preview-এর উপরের দিকে মুখ সরান";
    case "down": return "preview-এর নিচের দিকে মুখ সরান";
    case "blink-close-1": return "চোখ বন্ধ করুন — ১/৩";
    case "blink-open-1": return "চোখ খুলুন — ১/৩";
    case "blink-close-2": return "চোখ বন্ধ করুন — ২/৩";
    case "blink-open-2": return "চোখ খুলুন — ২/৩";
    case "blink-close-3": return "চোখ বন্ধ করুন — ৩/৩";
    case "blink-open-3": return "চোখ খুলুন — ৩/৩";
    default: return "যাচাই সম্পন্ন";
  }
};

const blinkScore = (result: FaceLandmarkerResult, label: string) =>
  result.faceBlendshapes[0]?.categories.find((category) => category.categoryName === label)?.score ?? 0;

const AdminVerifyPage = () => {
  const navigate = useNavigate();
  const { completeVerification, setMainAppMode } = useAdmin();
  const { user, signOut } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const animationRef = useRef<number | null>(null);
  const stepIndexRef = useRef(0);
  const streakRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const lastDetectionAtRef = useRef(0);
  const [stage, setStage] = useState<VerificationStage>("face");
  const [stepIndex, setStepIndex] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [modelLoading, setModelLoading] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [age, setAge] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const stopCamera = () => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
    setFaceDetected(false);
    setModelLoading(false);
  };

  useEffect(() => () => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    landmarkerRef.current?.close();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraUnavailable(true);
      setError("এই browser-এ camera পাওয়া যাচ্ছে না। চাইলে বিকল্প যাচাই বেছে নিন।");
      return;
    }

    setError("");
    setCameraUnavailable(false);
    setModelLoading(true);
    stepIndexRef.current = 0;
    streakRef.current = 0;
    setStepIndex(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("camera_preview_unavailable");
      video.srcObject = stream;
      await video.play();
      setCameraReady(true);

      const { FaceLandmarker: FaceLandmarkerApi, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_BASE);
      let detector: FaceLandmarker;
      try {
        detector = await FaceLandmarkerApi.createFromOptions(vision, {
          baseOptions: { modelAssetPath: faceLandmarkerAsset.url, delegate: "GPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
      } catch {
        detector = await FaceLandmarkerApi.createFromOptions(vision, {
          baseOptions: { modelAssetPath: faceLandmarkerAsset.url, delegate: "CPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
      }
      landmarkerRef.current = detector;
      setModelLoading(false);

      const processFrame = (timestamp: number) => {
        const currentVideo = videoRef.current;
        const currentDetector = landmarkerRef.current;
        if (!currentVideo || !currentDetector) return;

        if (
          currentVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
          currentVideo.currentTime !== lastVideoTimeRef.current &&
          timestamp - lastDetectionAtRef.current >= 180
        ) {
          lastVideoTimeRef.current = currentVideo.currentTime;
          lastDetectionAtRef.current = timestamp;
          const result = currentDetector.detectForVideo(currentVideo, timestamp);
          const landmarks = result.faceLandmarks[0];
          const observation = landmarks
            ? faceObservationFromLandmarks(landmarks, blinkScore(result, "eyeBlinkLeft"), blinkScore(result, "eyeBlinkRight"))
            : null;
          setFaceDetected((current) => current === Boolean(observation) ? current : Boolean(observation));

          const currentStep = ADMIN_LIVENESS_STEP_IDS[stepIndexRef.current];
          if (currentStep && isAdminLivenessStepSatisfied(currentStep, observation)) {
            streakRef.current += 1;
            if (streakRef.current >= REQUIRED_MATCH_FRAMES) {
              const nextStepIndex = stepIndexRef.current + 1;
              stepIndexRef.current = nextStepIndex;
              streakRef.current = 0;
              setStepIndex(nextStepIndex);
            }
          } else {
            streakRef.current = 0;
          }
        }

        animationRef.current = requestAnimationFrame(processFrame);
      };
      animationRef.current = requestAnimationFrame(processFrame);
    } catch {
      stopCamera();
      setCameraUnavailable(true);
      setError("Camera বা স্থানীয় face scan চালু করা যায়নি। চাইলে বিকল্প যাচাই বেছে নিন।");
    } finally {
      setModelLoading(false);
    }
  };

  const confirmAge = () => {
    if (!isValidSelfDeclaredAdminAge(age)) {
      setError(`বয়স ${MIN_SUPER_ADMIN_AGE}–120-এর মধ্যে লিখুন।`);
      return;
    }
    setError("");
    setStage("super-admin");
  };

  const finishVerification = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        setError("Session শেষ হয়েছে। আবার Admin Login করুন।");
        return;
      }
      const { data: isSuperAdmin, error: roleError } = await supabase.rpc("is_super_admin");
      if (roleError || isSuperAdmin !== true) {
        setError("Server Super Admin অনুমতি নিশ্চিত করতে পারেনি।");
        return;
      }
      const { data: savedProfile, error: profileError } = await supabase.from("profiles")
        .update({ age: Number(age) })
        .eq("user_id", authData.user.id)
        .select("user_id")
        .maybeSingle();
      if (profileError || !savedProfile) {
        setError("বয়স private profile-এ সংরক্ষণ হয়নি। আবার চেষ্টা করুন।");
        return;
      }
      stopCamera();
      completeVerification();
      navigate("/admin/dashboard", { replace: true });
    } catch {
      setError("যাচাই সম্পন্ন হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  };

  const displayName = typeof user?.user_metadata.full_name === "string" && user.user_metadata.full_name.trim()
    ? user.user_metadata.full_name.trim()
    : "Super Admin";
  const currentStep = ADMIN_LIVENESS_STEP_IDS[stepIndex];
  const livenessComplete = stepIndex >= ADMIN_LIVENESS_STEP_IDS.length;

  return (
    <main className="dark min-h-screen bg-background px-4 py-6 text-foreground sm:py-10">
      <div className="mx-auto w-full max-w-lg space-y-5">
        <header className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">SSC MASTER AI · ADMIN</p>
            <h1 className="mt-1 text-lg font-bold">Super Admin verification</h1>
          </div>
        </header>

        <div className="grid grid-cols-3 gap-2" aria-label="Verification progress">
          {[
            { id: "face", label: "Face scan", active: stage === "face" },
            { id: "age", label: "Age login", active: stage === "age" },
            { id: "super-admin", label: "Super Admin", active: stage === "super-admin" },
          ].map((item, index) => (
            <div key={item.id} className={`flex min-h-11 items-center gap-2 border-b-2 px-1 pb-2 text-xs ${item.active ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current">{index + 1}</span>
              <span className="min-w-0 break-words">{item.label}</span>
            </div>
          ))}
        </div>

        {stage === "face" && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
            <div>
              <h2 className="text-base font-semibold">FACE SCAN VERIFICATION</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">সোজা তাকান, ডানে-বামে ও উপরে-নিচে মুখ সরান, তারপর তিনবার চোখ বন্ধ ও খুলুন।</p>
            </div>

            <div className="relative aspect-video overflow-hidden rounded-md border border-border bg-muted">
              <video ref={videoRef} autoPlay muted playsInline aria-label="এই device-এ চলমান camera preview" className={`absolute inset-0 h-full w-full object-cover -scale-x-100 ${cameraReady ? "opacity-100" : "opacity-0"}`} />
              {!cameraReady && <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">{cameraUnavailable ? <CameraOff className="h-8 w-8" aria-hidden="true" /> : <ScanFace className="h-8 w-8" aria-hidden="true" />}</div>}
              <div className="pointer-events-none absolute inset-[18%] rounded-lg border-2 border-primary/70" />
              <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded-sm bg-background/90 px-2 py-1 text-[11px] text-foreground">
                <span className={`h-2 w-2 rounded-full ${faceDetected ? "bg-primary" : "bg-muted-foreground"}`} />
                {faceDetected ? "Face detected" : "Face not detected"}
              </div>
            </div>

            {cameraReady && (
              <div className="space-y-3">
                <div className="grid grid-cols-6 gap-1" aria-label={`Completed ${stepIndex} of ${ADMIN_LIVENESS_STEP_IDS.length} actions`}>
                  {ADMIN_LIVENESS_STEP_IDS.map((step, index) => (
                    <span key={step} className={`flex h-7 items-center justify-center rounded-sm text-[10px] font-semibold ${index < stepIndex ? "bg-primary text-primary-foreground" : index === stepIndex ? "border border-primary bg-primary/10 text-primary" : "border border-border bg-muted text-muted-foreground"}`}>
                      {index < stepIndex ? <Check className="h-3.5 w-3.5" aria-label="সম্পন্ন" /> : index + 1}
                    </span>
                  ))}
                </div>
                <p aria-live="polite" className="min-h-6 text-center text-base font-semibold">
                  {modelLoading ? "স্থানীয় face scan প্রস্তুত হচ্ছে…" : instructionForStep(currentStep)}
                </p>
              </div>
            )}

            <p className="text-xs leading-relaxed text-muted-foreground">Camera frames শুধু এই device-এ সাময়িকভাবে বিশ্লেষণ হয়; কোনো ভিডিও বা face template সংরক্ষণ/আপলোড হয় না। এটি liveness check, পরিচয় যাচাই নয়—Admin অনুমতি server-এ যাচাই হবে।</p>

            {!cameraReady ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Button type="button" onClick={() => void startCamera()} disabled={modelLoading} className="w-full">
                  {modelLoading ? <ScanFace aria-hidden="true" /> : <Camera aria-hidden="true" />}
                  {cameraUnavailable ? "আবার চেষ্টা করুন" : "Camera চালু করুন"}
                </Button>
                {cameraUnavailable && <Button type="button" variant="outline" onClick={() => { stopCamera(); setStage("age"); setError(""); }} className="w-full">বিকল্প যাচাই</Button>}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <Button type="button" variant="outline" onClick={stopCamera} className="w-full"><CameraOff aria-hidden="true" />Camera বন্ধ</Button>
                <Button type="button" onClick={() => { stopCamera(); setError(""); setStage("age"); }} disabled={!livenessComplete || modelLoading} className="w-full">
                  <Check aria-hidden="true" />CONFIRM
                </Button>
              </div>
            )}
          </section>
        )}

        {stage === "age" && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <GraduationCap className="h-6 w-6 text-primary" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold">AGE VERIFICATION</h2>
                <p className="mt-1 text-xs text-muted-foreground">বয়স নিজের ঘোষণার ভিত্তিতে; camera দিয়ে অনুমান করা হয় না।</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-age">Age</Label>
              <Input id="admin-age" type="number" inputMode="numeric" min={MIN_SUPER_ADMIN_AGE} max={120} value={age} onChange={(event) => setAge(event.target.value)} placeholder="বয়স লিখুন" />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">বয়সটি private profile-এ সংরক্ষিত হবে। Super Admin অনুমতি আলাদাভাবে server-এ যাচাই হয়; বর্তমানে ১৮+ নিয়ম প্রযোজ্য।</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={() => setStage("face")}><ArrowLeft aria-hidden="true" />পেছনে</Button>
              <Button type="button" onClick={confirmAge}><Check aria-hidden="true" />AGE LOGIN</Button>
            </div>
          </section>
        )}

        {stage === "super-admin" && (
          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-muted-foreground">FINAL ACCOUNT CHECK</p>
                <h2 className="mt-1 text-lg font-bold">SUPER ADMIN</h2>
              </div>
            </div>
            <div className="border-y border-border py-4">
              <p className="text-xs text-muted-foreground">Super Admin Name</p>
              <p className="mt-1 break-words text-base font-semibold">{displayName}</p>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">চালিয়ে গেলে session এবং Super Admin role server-এ আবার যাচাই হবে।</p>
            {error && <p role="alert" className="text-sm leading-relaxed text-destructive">{error}</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={() => setStage("age")}><ArrowLeft aria-hidden="true" />পেছনে</Button>
              <Button type="button" onClick={() => void finishVerification()} disabled={busy} aria-busy={busy}>
                {busy ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
                {busy ? "যাচাই হচ্ছে…" : "SUPER ADMIN LOGIN"}
              </Button>
            </div>
          </section>
        )}

        {error && stage !== "super-admin" && <p role="alert" className="text-sm leading-relaxed text-destructive">{error}</p>}

        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="ghost" onClick={() => { stopCamera(); setMainAppMode(true); navigate("/"); }} className="w-full">Student app</Button>
          <Button type="button" variant="ghost" onClick={() => { stopCamera(); void signOut(); navigate("/admin/login"); }} className="w-full"><LogOut aria-hidden="true" />Log out</Button>
        </div>
      </div>
    </main>
  );
};

export default AdminVerifyPage;
