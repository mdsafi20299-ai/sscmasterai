import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line as DreiLine, OrbitControls as DreiOrbitControls, Stars as DreiStars } from "@react-three/drei";
import type { Group } from "three";
import { ArrowLeft, Maximize2, Minimize2, Pause, Play, RotateCcw, Sparkles } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import BookLogoGrid from "@/components/BookLogoGrid";
import ChoiceList from "@/components/ChoiceList";
import StudyPathBar from "@/components/StudyPathBar";
import { useSchoolLibrary } from "@/hooks/useSchoolLibrary";
import { LAB_SUBJECT_TITLES, sameTitle } from "@/lib/bookChapters";
import { useBookChapters } from "@/hooks/useBookChapters";
import { classScopedLabSimulations, clampFractionNumerator, labSubjectPath, mergeLabChapters } from "@/lib/educationLabRules";
import { T, threeSafe } from "@/components/three/T";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Line = threeSafe<any>(DreiLine);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const OrbitControls = threeSafe<any>(DreiOrbitControls);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Stars = threeSafe<any>(DreiStars);
import { EDUCATION_SIMULATIONS, type SimulationTopic } from "@/data/educationSimulations";
import LabCameraRig from "@/components/lab/LabCameraRig";
import LabControlPanel from "@/components/lab/LabControlPanel";
import PrimaryMathScene from "@/components/lab/PrimaryMathScene";
import { loadLabSettings, narrationVoice, saveLabSettings, type LabSettings } from "@/lib/labControls";
import { EDUCATION_TYPE_LABELS } from "@/lib/studentClass";

const tokenColor = (name: string) => {
  if (typeof document === "undefined") return "currentColor";
  const [hue, saturation, lightness] = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/);
  return hue && saturation && lightness ? `hsl(${hue}, ${saturation}, ${lightness})` : "currentColor";
};

const ringPoints = (radius: number): [number, number, number][] =>
  Array.from({ length: 81 }, (_, index) => {
    const angle = (index / 80) * Math.PI * 2;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  });

const CameraTarget = ({ position }: { position: [number, number, number] }) => {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, position[0], position[1], position[2]]);
  return null;
};

const Moon = ({ speed, paused, color }: { speed: number; paused: boolean; color: string }) => {
  const orbit = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && orbit.current) orbit.current.rotation.y += delta * speed * 2.4; });
  return <T.group ref={orbit}><T.mesh position={[0.9, 0.02, 0]}><T.sphereGeometry args={[0.16, 24, 24]} /><T.meshStandardMaterial color={color} roughness={0.95} /></T.mesh></T.group>;
};

const EarthOrbit = ({ radius, speed, paused, earthColor, moonColor }: { radius: number; speed: number; paused: boolean; earthColor: string; moonColor: string }) => {
  const orbit = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && orbit.current) orbit.current.rotation.y += delta * speed; });
  return (
    <T.group ref={orbit}>
      <T.group position={[radius, 0, 0]}>
        <T.mesh><T.sphereGeometry args={[0.43, 36, 36]} /><T.meshStandardMaterial color={earthColor} roughness={0.65} /></T.mesh>
        <Moon speed={speed} paused={paused} color={moonColor} />
      </T.group>
    </T.group>
  );
};

const ElectronOrbit = ({ radius, speed, paused, color, tilt }: { radius: number; speed: number; paused: boolean; color: string; tilt: number }) => {
  const orbit = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && orbit.current) orbit.current.rotation.y += delta * speed; });
  return (
    <T.group ref={orbit} rotation={[tilt, 0, tilt * 0.45]}>
      <Line points={ringPoints(radius)} color={color} lineWidth={1} transparent opacity={0.6} />
      <T.mesh position={[radius, 0, 0]}><T.sphereGeometry args={[0.12, 20, 20]} /><T.meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.75} /></T.mesh>
    </T.group>
  );
};

const AtomScene = ({ speed, paused, nucleusColor, electronColor, lowPerformance }: { speed: number; paused: boolean; nucleusColor: string; electronColor: string; lowPerformance: boolean }) => (
  <>
    <T.ambientLight intensity={0.75} />
    <T.pointLight position={[0, 0, 5]} intensity={2} color={electronColor} />
    <T.mesh><T.sphereGeometry args={[0.48, lowPerformance ? 16 : 32, lowPerformance ? 16 : 32]} /><T.meshStandardMaterial color={nucleusColor} emissive={nucleusColor} emissiveIntensity={0.35} /></T.mesh>
    <ElectronOrbit radius={1.4} speed={speed} paused={paused} color={electronColor} tilt={0} />
    <ElectronOrbit radius={1.4} speed={speed * 0.82} paused={paused} color={electronColor} tilt={Math.PI / 2.6} />
    <ElectronOrbit radius={1.4} speed={speed * 0.68} paused={paused} color={electronColor} tilt={-Math.PI / 2.8} />
    <OrbitControls enablePan enableZoom minDistance={3} maxDistance={8} enableDamping />
  </>
);

type Solid = "cube" | "sphere" | "cylinder" | "cone";
const SolidModel = ({ solid, paused, speed, color }: { solid: Solid; paused: boolean; speed: number; color: string }) => {
  const model = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && model.current) { model.current.rotation.y += delta * speed; model.current.rotation.x += delta * speed * 0.35; } });
  return (
    <>
      <T.ambientLight intensity={0.8} />
      <T.directionalLight position={[4, 5, 6]} intensity={2.2} />
      <T.group ref={model}>
        {solid === "cube" && <T.mesh><T.boxGeometry args={[2, 2, 2]} /><T.meshStandardMaterial color={color} roughness={0.38} /></T.mesh>}
        {solid === "sphere" && <T.mesh><T.sphereGeometry args={[1.2, 32, 24]} /><T.meshStandardMaterial color={color} roughness={0.38} /></T.mesh>}
        {solid === "cylinder" && <T.mesh><T.cylinderGeometry args={[0.9, 0.9, 1.8, 32]} /><T.meshStandardMaterial color={color} roughness={0.38} /></T.mesh>}
        {solid === "cone" && <T.mesh><T.coneGeometry args={[1.1, 2, 32]} /><T.meshStandardMaterial color={color} roughness={0.38} /></T.mesh>}
      </T.group>
      <OrbitControls enablePan enableZoom minDistance={3} maxDistance={9} enableDamping />
    </>
  );
};

const AnimalCellScene = ({ paused, speed, membraneColor, nucleusColor }: { paused: boolean; speed: number; membraneColor: string; nucleusColor: string }) => {
  const organelles = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && organelles.current) organelles.current.rotation.y += delta * speed * 0.35; });
  return (
    <>
      <T.ambientLight intensity={0.75} /><T.directionalLight position={[3, 5, 6]} intensity={1.8} />
      <T.mesh><T.sphereGeometry args={[1.45, 28, 22]} /><T.meshStandardMaterial color={membraneColor} transparent opacity={0.18} wireframe /></T.mesh>
      <T.group ref={organelles}>
        <T.mesh><T.sphereGeometry args={[0.5, 24, 20]} /><T.meshStandardMaterial color={nucleusColor} roughness={0.55} /></T.mesh>
        <T.mesh position={[0.9, 0.3, 0.2]}><T.sphereGeometry args={[0.18, 16, 12]} /><T.meshStandardMaterial color={membraneColor} /></T.mesh>
        <T.mesh position={[-0.8, -0.5, 0.3]}><T.sphereGeometry args={[0.15, 16, 12]} /><T.meshStandardMaterial color={membraneColor} /></T.mesh>
        <T.mesh position={[0.2, -0.9, -0.45]}><T.sphereGeometry args={[0.12, 16, 12]} /><T.meshStandardMaterial color={nucleusColor} /></T.mesh>
      </T.group>
      <OrbitControls enablePan enableZoom minDistance={3} maxDistance={8} enableDamping />
    </>
  );
};

const EarthRotationScene = ({ paused, speed, globeColor, landColor, axisColor }: { paused: boolean; speed: number; globeColor: string; landColor: string; axisColor: string }) => {
  const globe = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && globe.current) globe.current.rotation.y += delta * speed * 0.55; });
  return (
    <>
      <T.ambientLight intensity={0.8} /><T.directionalLight position={[4, 5, 6]} intensity={2} />
      <T.group ref={globe}>
        <T.mesh><T.sphereGeometry args={[1.28, 32, 24]} /><T.meshStandardMaterial color={globeColor} roughness={0.72} /></T.mesh>
        <T.mesh position={[-0.28, 0.45, 1.08]} scale={[0.62, 0.34, 0.1]}><T.sphereGeometry args={[1, 24, 16]} /><T.meshStandardMaterial color={landColor} roughness={0.88} /></T.mesh>
        <T.mesh position={[0.42, -0.42, 1]} scale={[0.34, 0.52, 0.1]}><T.sphereGeometry args={[1, 24, 16]} /><T.meshStandardMaterial color={landColor} roughness={0.88} /></T.mesh>
        <T.mesh position={[-0.95, 0.08, 0.75]} scale={[0.25, 0.32, 0.08]}><T.sphereGeometry args={[1, 20, 14]} /><T.meshStandardMaterial color={landColor} roughness={0.88} /></T.mesh>
        <T.mesh position={[1.2, 0.22, 0.2]}><T.sphereGeometry args={[0.08, 14, 12]} /><T.meshStandardMaterial color={axisColor} emissive={axisColor} emissiveIntensity={0.6} /></T.mesh>
      </T.group>
      <Line points={[[0, -1.7, 0], [0, 1.7, 0]]} color={axisColor} lineWidth={2} />
      <OrbitControls enablePan enableZoom minDistance={3} maxDistance={8} enableDamping />
    </>
  );
};

const WaterMoleculeScene = ({ paused, speed, oxygenColor, hydrogenColor, lowPerformance }: { paused: boolean; speed: number; oxygenColor: string; hydrogenColor: string; lowPerformance: boolean }) => {
  const molecule = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && molecule.current) molecule.current.rotation.y += delta * speed * 0.4; });
  return (
    <>
      <T.ambientLight intensity={0.75} /><T.directionalLight position={[4, 5, 6]} intensity={2} />
      <T.group ref={molecule}>
        <Line points={[[0, 0, 0], [-0.78, 0.64, 0]]} color={hydrogenColor} lineWidth={3} />
        <Line points={[[0, 0, 0], [0.78, 0.64, 0]]} color={hydrogenColor} lineWidth={3} />
        <T.mesh><T.sphereGeometry args={[0.52, lowPerformance ? 16 : 28, lowPerformance ? 16 : 28]} /><T.meshStandardMaterial color={oxygenColor} roughness={0.55} /></T.mesh>
        <T.mesh position={[-0.78, 0.64, 0]}><T.sphereGeometry args={[0.31, lowPerformance ? 14 : 22, lowPerformance ? 14 : 22]} /><T.meshStandardMaterial color={hydrogenColor} roughness={0.55} /></T.mesh>
        <T.mesh position={[0.78, 0.64, 0]}><T.sphereGeometry args={[0.31, lowPerformance ? 14 : 22, lowPerformance ? 14 : 22]} /><T.meshStandardMaterial color={hydrogenColor} roughness={0.55} /></T.mesh>
      </T.group>
      <OrbitControls enablePan enableZoom minDistance={3} maxDistance={8} enableDamping />
    </>
  );
};

const PlantCellScene = ({ paused, speed, wallColor, nucleusColor, lowPerformance }: { paused: boolean; speed: number; wallColor: string; nucleusColor: string; lowPerformance: boolean }) => {
  const organelles = useRef<Group>(null);
  useFrame((_state, delta) => { if (!paused && organelles.current) organelles.current.rotation.y += delta * speed * 0.25; });
  const sphereSegments = lowPerformance ? 14 : 22;
  return (
    <>
      <T.ambientLight intensity={0.8} /><T.directionalLight position={[4, 5, 6]} intensity={1.8} />
      <T.mesh><T.boxGeometry args={[2.6, 1.65, 1.25]} /><T.meshStandardMaterial color={wallColor} wireframe transparent opacity={0.8} /></T.mesh>
      <T.mesh><T.boxGeometry args={[2.35, 1.4, 1.0]} /><T.meshStandardMaterial color={wallColor} transparent opacity={0.12} /></T.mesh>
      <T.group ref={organelles}>
        <T.mesh position={[0.28, 0, 0]}><T.boxGeometry args={[0.86, 0.9, 0.7]} /><T.meshStandardMaterial color={wallColor} transparent opacity={0.4} /></T.mesh>
        <T.mesh position={[-0.73, 0.32, 0.02]}><T.sphereGeometry args={[0.29, sphereSegments, sphereSegments]} /><T.meshStandardMaterial color={nucleusColor} roughness={0.55} /></T.mesh>
        {([[-0.75, -0.5, 0.38], [0.8, 0.52, -0.32], [0.88, -0.52, 0.3], [-0.7, 0.62, -0.38]] as [number, number, number][]).map((position, index) => <T.mesh key={index} position={position}><T.sphereGeometry args={[0.13, sphereSegments, sphereSegments]} /><T.meshStandardMaterial color={wallColor} roughness={0.55} /></T.mesh>)}
      </T.group>
      <OrbitControls enablePan enableZoom minDistance={3} maxDistance={8} enableDamping />
    </>
  );
};

const ForceScene = ({ paused, speed, objectColor, forceColor }: { paused: boolean; speed: number; objectColor: string; forceColor: string }) => {
  const object = useRef<Group>(null);
  useFrame((state, delta) => {
    if (!paused && object.current) {
      object.current.position.x = Math.sin(state.clock.elapsedTime * speed) * 0.45;
      object.current.rotation.y += delta * speed * 0.25;
    }
  });
  return (
    <>
      <T.ambientLight intensity={0.8} /><T.directionalLight position={[4, 5, 6]} intensity={2} />
      <T.group ref={object}><T.mesh><T.boxGeometry args={[1.15, 1.15, 1.15]} /><T.meshStandardMaterial color={objectColor} roughness={0.5} /></T.mesh></T.group>
      <Line points={[[0.45, 0, 0.62], [1.75, 0, 0.62]]} color={forceColor} lineWidth={3} />
      <T.mesh position={[1.78, 0, 0.62]} rotation={[0, 0, -Math.PI / 2]}><T.coneGeometry args={[0.18, 0.42, 18]} /><T.meshStandardMaterial color={forceColor} /></T.mesh>
      <OrbitControls enablePan enableZoom minDistance={3} maxDistance={8} enableDamping />
    </>
  );
};

const EducationLabPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSimulation = searchParams.get("topic");
  const bookParam = searchParams.get("book");
  const chapterParam = searchParams.get("chapter");
  const { books: libraryBooks, studentClass, educationType, educationTypeChosen, loading: libraryLoading } = useSchoolLibrary();
  const allAllowedSimulations = useMemo(() => libraryBooks.flatMap((book) => classScopedLabSimulations(book.title, studentClass)), [libraryBooks, studentClass]);
  const labBooks = useMemo(() => libraryBooks.length > 0
    ? libraryBooks.map((book) => ({ id: book.id, title: book.title }))
    : Object.values(LAB_SUBJECT_TITLES).map((title) => ({ id: title, title })), [libraryBooks]);
  const selectedBook = libraryBooks.find((book) => sameTitle(book.title, bookParam ?? "")) ?? null;
  const { chapters: curriculumChapters, source: chapterSource, loading: chaptersLoading } = useBookChapters(selectedBook, studentClass);
  const subjectPath = labSubjectPath(selectedBook?.title ?? bookParam ?? "");
  const bookSimulations = selectedBook ? classScopedLabSimulations(selectedBook.title, studentClass) : [];
  const requestedTopic = (selectedBook ? bookSimulations : allAllowedSimulations).find((item) => item.id === requestedSimulation);
  const requestedBookTopic = requestedSimulation?.startsWith("book-topic:") ? requestedSimulation.slice("book-topic:".length) : null;
  const view: "book" | "chapter" | "topic" | "chapter-content" | "topic-unavailable" | "viewer" = requestedTopic
    ? "viewer"
    : requestedBookTopic ? "topic-unavailable"
      : bookParam && chapterParam && subjectPath === "chapter-and-topic" ? "topic"
        : bookParam && chapterParam ? "chapter-content"
          : bookParam ? "chapter" : "book";
  const chapterNames = mergeLabChapters(curriculumChapters.map((item) => item.title), bookSimulations.map((item) => item.chapter));
  const selectedCurriculumChapter = curriculumChapters.find((item) => sameTitle(item.title, chapterParam ?? ""));
  const chapterSimulations = bookSimulations.filter((item) => sameTitle(item.chapter, chapterParam ?? ""));
  const topicChoices = [
    ...(selectedCurriculumChapter?.topics ?? []).map((title) => {
      const simulation = chapterSimulations.find((item) => sameTitle(item.topic, title));
      return { key: simulation?.id ?? `book-topic:${title}`, title, hint: simulation ? "3D concept demo · পাঠ্যবইয়ের অধ্যায়ের বিকল্প নয়" : "যাচাইকৃত পাঠ্যবইয়ের Topic · এর 3D animation এখনো যুক্ত হয়নি" };
    }),
    ...chapterSimulations.filter((simulation) => !(selectedCurriculumChapter?.topics ?? []).some((title) => sameTitle(title, simulation.topic)))
      .map((simulation) => ({ key: simulation.id, title: simulation.topic, hint: "3D concept demo · এটি অফিসিয়াল পাঠ্যবইয়ের Topic নয়" })),
  ];
  const goTo = (next: { book?: string; chapter?: string; topic?: string }) => {
    const params = new URLSearchParams();
    if (next.book) params.set("book", next.book);
    if (next.chapter) params.set("chapter", next.chapter);
    if (next.topic) params.set("topic", next.topic);
    setSearchParams(params);
  };
  const { user } = useAuth();
  const notesStorageKey = `ssc-3d-study-notes-v1:${user?.id ?? "device"}`;
  const [simulationId, setSimulationId] = useState<SimulationTopic["id"]>(() => EDUCATION_SIMULATIONS.find((item) => item.id === requestedSimulation)?.id ?? "orbit");
  const [speed, setSpeed] = useState(0.6);
  const [radius, setRadius] = useState(3.2);
  const [paused, setPaused] = useState(false);
  const [focus, setFocus] = useState<"sun" | "earth" | "moon">("earth");
  const [solid, setSolid] = useState<Solid>("cube");
  const [count, setCount] = useState(5);
  const [denominator, setDenominator] = useState(4);
  const [numerator, setNumerator] = useState(1);
  const [lowPerformance, setLowPerformance] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches);
  const [studyMode, setStudyMode] = useState<"workspace" | "self-practice">("workspace");
  const [practiceDraft, setPracticeDraft] = useState("");
  const [practiceNotes, setPracticeNotes] = useState<Array<{ id: string; topic: string; note: string; createdAt: number }>>([]);
  const [loadedNotesKey, setLoadedNotesKey] = useState("");
  const viewerRef = useRef<HTMLElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraResetVersion, setCameraResetVersion] = useState(0);
  const [labSettings, setLabSettings] = useState<LabSettings>(() => loadLabSettings());
  // Narration never starts by itself: it is off on every visit until the student turns it on.
  const [narrating, setNarrating] = useState(false);
  const narrationAvailable = typeof window !== "undefined" && "speechSynthesis" in window;
  const changeLabSettings = (next: LabSettings) => {
    if (next.style !== labSettings.style) setCameraResetVersion((value) => value + 1);
    setLabSettings(next);
    saveLabSettings(next);
  };
  const sunColor = useMemo(() => tokenColor("--edu-sun"), []);
  const earthColor = useMemo(() => tokenColor("--edu-earth"), []);
  const moonColor = useMemo(() => tokenColor("--edu-moon"), []);
  const orbitColor = useMemo(() => tokenColor("--edu-orbit"), []);
  const landColor = useMemo(() => tokenColor("--edu-land"), []);
  const points = useMemo(() => ringPoints(radius), [radius]);
  const topic = EDUCATION_SIMULATIONS.find((item) => item.id === simulationId);
  const subject = topic?.subject ?? "Physics";
  const subjectTopics = EDUCATION_SIMULATIONS.filter((item) => item.subject === subject);
  const [chapter, setChapter] = useState(() => EDUCATION_SIMULATIONS.find((item) => item.id === requestedSimulation)?.chapter ?? "পৃথিবী ও মহাকাশ");
  const viewerBook = bookParam ?? LAB_SUBJECT_TITLES[subject] ?? subject;

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(document.fullscreenElement === viewerRef.current);
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  useEffect(() => {
    const requested = EDUCATION_SIMULATIONS.find((item) => item.id === requestedSimulation);
    if (!requested) return;
    setSimulationId(requested.id);
    setChapter(requested.chapter);
  }, [requestedSimulation]);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(notesStorageKey) || "[]");
      const valid = Array.isArray(saved) ? saved.filter((item): item is { id: string; topic: string; note: string; createdAt: number } => typeof item === "object" && item !== null && typeof (item as { id?: unknown }).id === "string" && typeof (item as { topic?: unknown }).topic === "string" && typeof (item as { note?: unknown }).note === "string" && typeof (item as { createdAt?: unknown }).createdAt === "number") : [];
      setPracticeNotes(valid);
    } catch { setPracticeNotes([]); }
    setLoadedNotesKey(notesStorageKey);
  }, [notesStorageKey]);

  useEffect(() => {
    if (loadedNotesKey !== notesStorageKey) return;
    try { localStorage.setItem(notesStorageKey, JSON.stringify(practiceNotes)); } catch { /* Leave the active study session available. */ }
  }, [loadedNotesKey, notesStorageKey, practiceNotes]);

  const savePracticeNote = () => {
    if (!practiceDraft.trim()) return;
    setPracticeNotes((current) => [{ id: crypto.randomUUID(), topic: topic?.topic ?? "3D Learning Lab", note: practiceDraft.trim(), createdAt: Date.now() }, ...current]);
    setPracticeDraft("");
  };

  const toggleFullscreen = async () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    try {
      if (document.fullscreenElement === viewer) await document.exitFullscreen();
      else await viewer.requestFullscreen();
    } catch {
      /* Keep the viewer usable when fullscreen is unavailable. */
    }
  };

  const focusText = simulationId === "orbit"
    ? ({ sun: "এই সরল মডেলের কেন্দ্রে সূর্য আছে। সূর্যের মহাকর্ষ পৃথিবীকে কক্ষপথে ধরে রাখে।", earth: "পৃথিবী সূর্যকে একবার প্রদক্ষিণ করে। গতি ও কক্ষপথের ব্যাসার্ধ বদলে চলনটি দেখো।", moon: "পৃথিবী সূর্যকে প্রদক্ষিণ করার সময় চাঁদ পৃথিবীকে প্রদক্ষিণ করে। আকার ও দূরত্ব এখানে তুলনামূলক, প্রকৃত মাপে নয়." } as const)[focus]
    : simulationId === "counting" ? `এখানে ${count}টি বল আছে। প্রতিটি বল একবার করে গুনে দেখো।`
      : simulationId === "fractions" ? `মোট ${denominator}টি সমান ভাগের মধ্যে ${numerator}টি নির্বাচিত। ভগ্নাংশ ${numerator}/${denominator}।`
        : topic?.explanation ?? "এই বিষয়ের মডেলটি বেছে নাও।";

  useEffect(() => {
    if (!narrationAvailable) return;
    window.speechSynthesis.cancel();
    if (!narrating || view !== "viewer" || studyMode !== "workspace") return;
    const utterance = new SpeechSynthesisUtterance(focusText);
    const voice = narrationVoice(labSettings);
    utterance.lang = "bn-BD";
    utterance.rate = voice.rate;
    utterance.volume = voice.volume;
    utterance.onend = () => setNarrating(false);
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis.cancel();
  }, [narrating, focusText, labSettings.voiceSpeed, labSettings.volume, narrationAvailable, view, studyMode]);

  const startAi = (kind: "learn" | "practice") => {
    const prompt = kind === "learn"
      ? `Class ${studentClass} শিক্ষার্থীর জন্য এই ধারণাটি বাংলায় ধাপে ধাপে শেখাও: ${subject} → ${topic?.chapter ?? ""} → ${topic?.topic ?? ""}. মডেলে থাকা অংশ: ${topic?.parts.map((part) => part.label).join(", ") ?? ""}. Simplified model limitation: ${topic?.limitation ?? ""}. এই সীমার বাইরে দৃশ্যমান অংশ বা বৈজ্ঞানিক ফল বানিও না.`
      : `Class ${studentClass} শিক্ষার্থীর জন্য ${subject} → ${topic?.chapter ?? ""} → ${topic?.topic ?? ""} বিষয়ে একটি AI-generated অনুশীলন প্রশ্ন দাও; উত্তর আগে দেখিও না। মডেলের সীমাবদ্ধতা: ${topic?.limitation ?? ""}`;
    navigate(`/chat?mode=ask&q=${encodeURIComponent(prompt)}`);
  };

  return (
    <AppLayout wide>
      <header className="header-dark flex items-center gap-3 px-5 pb-5 pt-6">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wide text-primary-foreground/70">SSC MASTER AI</p>
          <h1 className="text-xl font-bold text-primary-foreground">3D Learning Lab</h1>
          <p className="mt-0.5 break-words text-[11px] font-semibold text-primary-foreground/85">{[studentClass ? `Class ${studentClass}` : "", educationTypeChosen ? EDUCATION_TYPE_LABELS[educationType] : "", view === "viewer" ? viewerBook : bookParam ?? ""].filter(Boolean).join(" • ") || "ইন্টারঅ্যাকটিভ বিজ্ঞান ও গণিত"}</p>
          {(view === "viewer" || chapterParam) && <p className="break-words text-[11px] text-primary-foreground/70">{[view === "viewer" ? topic?.chapter ?? chapter : chapterParam, view === "viewer" ? topic?.topic : ""].filter(Boolean).join(" • ")}</p>}
        </div>
        <Button type="button" size="sm" variant="secondary" onClick={() => navigate("/learning-lab/curriculum")} className="shrink-0">সব বিষয়</Button>
      </header>

      {view === "topic-unavailable" ? <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 pb-24">
        <StudyPathBar steps={[{ label: "সব বিষয়", onClick: () => goTo({}) }, { label: bookParam ?? "", onClick: () => goTo({ book: bookParam ?? undefined }) }, { label: chapterParam ?? "", onClick: () => goTo({ book: bookParam ?? undefined, chapter: chapterParam ?? undefined }) }, { label: requestedBookTopic ?? "" }]} />
        <section className="space-y-3 rounded-xl border border-border bg-card p-5"><p className="text-xs font-semibold text-primary">{bookParam} · {chapterParam}</p><h2 className="text-lg font-bold text-foreground">{requestedBookTopic}</h2><p className="text-sm leading-relaxed text-muted-foreground">এই যাচাইকৃত Topic-এর জন্য এখনো কোনো 3D বা 2D animation প্রকাশিত হয়নি। ভুল বা অযাচাইকৃত দৃশ্য দেখানোর বদলে এখানে স্পষ্টভাবে জানানো হচ্ছে।</p>{selectedCurriculumChapter?.lessonText && <p className="whitespace-pre-wrap border-l-2 border-primary/40 pl-3 text-sm leading-relaxed text-foreground">{selectedCurriculumChapter.lessonText}</p>}<Button type="button" variant="outline" onClick={() => goTo({ book: bookParam ?? undefined, chapter: chapterParam ?? undefined })}>Topic তালিকায় ফিরে যাও</Button></section>
      </main> : view !== "viewer" ? <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-5 pb-24">
        {view !== "book" && <StudyPathBar steps={[{ label: "সব বিষয়", onClick: () => goTo({}) }, { label: bookParam ?? "", onClick: view === "topic" || view === "chapter-content" ? () => goTo({ book: bookParam ?? undefined }) : undefined }, ...((view === "topic" || view === "chapter-content") ? [{ label: chapterParam ?? "" }] : [])]} />}
        {view === "book" && <section className="space-y-3"><div><h2 className="text-sm font-bold text-foreground">বিষয় বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">{studentClass ? `Class ${studentClass} · ` : ""}তোমার সংরক্ষিত School/Madrasa পাঠ্যক্রমের বিষয়। শুধু বর্তমান Class-এর বই দেখানো হয়।</p></div>{libraryLoading ? <p role="status" className="text-xs text-muted-foreground">বিষয় লোড হচ্ছে…</p> : !educationTypeChosen ? <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">School/Madrasa নির্বাচন না করা পর্যন্ত কোনো বিষয় বা বই দেখানো হবে না।</p> : libraryBooks.length ? <BookLogoGrid books={labBooks} studentClass={studentClass} onSelect={(book) => goTo({ book: book.title })} note={(book) => { const count = classScopedLabSimulations(book.title, studentClass).length; return count ? `${count}টি Class-উপযুক্ত 3D demo` : "যাচাইকৃত বিষয়বস্তু যোগ হলে দেখাবে"; }} /> : <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">এই Class-এর প্রকাশিত বই পাওয়া যায়নি। Admin যাচাইকৃত পাঠ্যক্রম প্রকাশ করলে এখানে দেখাবে।</p>}</section>}
        {view === "chapter" && <section className="space-y-3"><div><h2 className="text-sm font-bold text-foreground">অধ্যায় বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">{bookParam} · {studentClass ? `Class ${studentClass}` : ""}</p></div>
          {chaptersLoading ? <p role="status" className="text-xs text-muted-foreground">যাচাইকৃত অধ্যায় লোড হচ্ছে…</p> : chapterNames.length > 0 ? <ChoiceList label="অধ্যায়" onSelect={(key) => {
            const demo = bookSimulations.find((item) => sameTitle(item.chapter, key));
            if (subjectPath === "chapter-only" && demo) goTo({ book: bookParam ?? undefined, chapter: key, topic: demo.id });
            else goTo({ book: bookParam ?? undefined, chapter: key });
          }} items={chapterNames.map((name) => {
            const curriculum = curriculumChapters.find((item) => sameTitle(item.title, name));
            const demos = bookSimulations.filter((item) => sameTitle(item.chapter, name));
            return { key: name, title: name, hint: curriculum ? `${curriculum.topics.length}টি যাচাইকৃত Topic${demos.length ? ` · ${demos.length}টি আলাদা 3D demo` : ""}` : "3D concept demo · অফিসিয়াল পাঠ্যবইয়ের অধ্যায় নয়" };
          })} /> : <div className="space-y-3 rounded-lg border border-border bg-card p-4"><p className="text-sm font-semibold text-foreground">এই বিষয়ে এখনো যাচাইকৃত অধ্যায় বা উপযুক্ত 3D demo প্রকাশিত হয়নি।</p><p className="text-xs text-muted-foreground">অধ্যায় ও Topic শুধু Super Admin-এর যাচাইকৃত বইয়ের উৎস থেকে যোগ হবে।</p><Button type="button" variant="outline" onClick={() => goTo({})}>অন্য বিষয় বেছে নাও</Button></div>}
        </section>}
        {view === "topic" && <section className="space-y-3"><div><h2 className="text-sm font-bold text-foreground">টপিক বেছে নাও</h2><p className="mt-1 text-[11px] text-muted-foreground">{chapterParam} · {bookParam}</p><p className="mt-1 text-[10px] text-muted-foreground">যাচাইকৃত পাঠ্যবইয়ের Topic ও আলাদা concept demo স্পষ্টভাবে চিহ্নিত।</p></div>
          {topicChoices.length ? <ChoiceList label="টপিক" onSelect={(key) => goTo({ book: bookParam ?? undefined, chapter: chapterParam ?? undefined, topic: key })} items={topicChoices} /> : <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">এই অধ্যায়ের যাচাইকৃত Topic বা উপযুক্ত 3D demo এখনো যোগ হয়নি।</p>}
        </section>}
        {view === "chapter-content" && <section className="space-y-3 rounded-xl border border-border bg-card p-5"><p className="text-xs font-semibold text-primary">{bookParam} · Class {studentClass}</p><h2 className="text-lg font-bold text-foreground">{chapterParam}</h2><p className="text-sm leading-relaxed text-muted-foreground">এটি chapter-only বিষয়; আলাদা Topic ধাপ নেই।</p>{selectedCurriculumChapter?.lessonText && <p className="whitespace-pre-wrap border-l-2 border-primary/40 pl-3 text-sm leading-relaxed text-foreground">{selectedCurriculumChapter.lessonText}</p>}<p className="text-xs text-muted-foreground">{chapterSource === "published" ? "Super Admin-যাচাইকৃত অধ্যায়" : chapterSource === "syllabus" ? "বর্তমান School Class 9–10 সিলেবাস তালিকা" : "এই অধ্যায়ে পাঠ বা animation এখনো প্রকাশিত হয়নি।"}</p><Button type="button" variant="outline" onClick={() => goTo({ book: bookParam ?? undefined })}>অধ্যায় তালিকায় ফিরে যাও</Button></section>}
      </main> : <main className="space-y-5 pb-6">
        <section className="border-b border-border px-4 py-3"><StudyPathBar steps={[{ label: "সব বই", onClick: () => goTo({}) }, { label: viewerBook, onClick: () => goTo({ book: viewerBook }) }, { label: topic?.chapter ?? chapter, onClick: () => goTo({ book: viewerBook, chapter: topic?.chapter ?? chapter }) }, { label: topic?.topic ?? "" }]} /></section>

        <section className="flex flex-wrap gap-2 px-4" role="group" aria-label="Learning modes">
          <Button type="button" size="sm" variant="outline" onClick={() => startAi("learn")}><Sparkles className="h-4 w-4" />AI দিয়ে শিখো</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => startAi("practice")}><Sparkles className="h-4 w-4" />AI দিয়ে Practice</Button>
          <Button type="button" size="sm" variant={studyMode === "self-practice" ? "default" : "outline"} onClick={() => setStudyMode("self-practice")}>নিজে Practice</Button>
          <Button type="button" size="sm" variant={studyMode === "workspace" ? "default" : "outline"} onClick={() => setStudyMode("workspace")}>3D Workspace</Button>
        </section>

        {studyMode === "workspace" ? (
          <>
            <section ref={viewerRef} className="edu-scene relative h-[55svh] min-h-[360px] max-h-[680px] w-full" aria-label={`${topic?.subject ?? ""} ${topic?.chapter ?? ""} ${topic?.topic ?? ""} interactive 3D simulation`}>
              <Canvas key={`${simulationId}-${cameraResetVersion}`} camera={{ position: [0, 5, simulationId === "orbit" ? 10 : 7], fov: 48 }} dpr={lowPerformance ? [1, 1.15] : [1, 2]} fallback={<p className="p-6 text-sm text-foreground">এই browser-এ 3D graphics চালু নেই। বিষয়টির ব্যাখ্যা নিচে আছে।</p>}>
                <Suspense fallback={null}>
                  <CameraTarget position={[0, simulationId === "orbit" ? 5 : 3.2, simulationId === "orbit" ? 10 : 7]} />
                  <LabCameraRig style={labSettings.style} topDown={simulationId === "orbit"} paused={paused} />
                  {labSettings.style === "4d" && simulationId !== "orbit" && !lowPerformance && <Stars radius={40} depth={22} count={700} factor={3} fade speed={0.6} />}
                  {simulationId === "orbit" && <><T.ambientLight intensity={0.48} /><T.pointLight position={[0, 0, 0]} intensity={3.5} color={sunColor} distance={20} />{!lowPerformance && <Stars radius={45} depth={25} count={900} factor={3} fade speed={0.2} />}<T.mesh><T.sphereGeometry args={[0.9, lowPerformance ? 24 : 48, lowPerformance ? 24 : 48]} /><T.meshStandardMaterial color={sunColor} emissive={sunColor} emissiveIntensity={1.4} roughness={0.8} /></T.mesh><Line points={points} color={orbitColor} lineWidth={1} transparent opacity={0.55} /><EarthOrbit radius={radius} speed={speed} paused={paused} earthColor={earthColor} moonColor={moonColor} /><OrbitControls enablePan enableZoom minDistance={4} maxDistance={18} enableDamping /></>}
                  {simulationId === "atom" && <AtomScene speed={speed} paused={paused} nucleusColor={sunColor} electronColor={earthColor} lowPerformance={lowPerformance} />}
                  {simulationId === "molecule" && <WaterMoleculeScene speed={speed} paused={paused} oxygenColor={sunColor} hydrogenColor={earthColor} lowPerformance={lowPerformance} />}
                  {simulationId === "geometry" && <SolidModel solid={solid} paused={paused} speed={speed} color={earthColor} />}
                  {(simulationId === "counting" || simulationId === "fractions") && <PrimaryMathScene kind={simulationId} count={count} numerator={numerator} denominator={denominator} paused={paused} speed={speed} color={earthColor} neutral={moonColor} />}
                  {simulationId === "force" && <ForceScene speed={speed} paused={paused} objectColor={earthColor} forceColor={orbitColor} />}
                  {simulationId === "cell" && <AnimalCellScene paused={paused} speed={speed} membraneColor={earthColor} nucleusColor={sunColor} />}
                  {simulationId === "plant-cell" && <PlantCellScene paused={paused} speed={speed} wallColor={earthColor} nucleusColor={sunColor} lowPerformance={lowPerformance} />}
                  {simulationId === "earth" && <EarthRotationScene paused={paused} speed={speed} globeColor={earthColor} landColor={landColor} axisColor={orbitColor} />}
                </Suspense>
              </Canvas>
              {labSettings.style === "2d" && <ul className="pointer-events-none absolute left-4 top-16 flex max-w-[60%] flex-col gap-1" aria-label="মডেলের লেবেল">{topic?.parts.map((part) => <li key={part.label} className="w-fit rounded-md bg-background/80 px-2 py-0.5 text-[11px] font-semibold text-foreground">{part.label}</li>)}</ul>}
              {labSettings.captions && <p className="pointer-events-none absolute inset-x-4 bottom-16 mx-auto max-w-2xl rounded-md bg-background/85 px-3 py-2 text-center text-xs leading-relaxed text-foreground" aria-live="polite">{focusText}</p>}
              <div className="absolute bottom-4 left-4 flex gap-2">
                <Button type="button" size="icon" aria-label={paused ? "Play simulation" : "Pause simulation"} onClick={() => setPaused((value) => !value)} className="h-9 w-9 rounded-full">{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</Button>
                <Button type="button" variant="secondary" size="icon" aria-label="Reset model and camera" onClick={() => { setSpeed(0.6); setRadius(3.2); setPaused(false); setSolid("cube"); setCameraResetVersion((value) => value + 1); }} className="h-9 w-9 rounded-full"><RotateCcw className="h-4 w-4" /></Button>
              </div>
              <div className="absolute right-4 top-4 flex gap-2"><Button type="button" size="icon" variant="secondary" aria-label={isFullscreen ? "Exit fullscreen" : "Open fullscreen"} onClick={() => void toggleFullscreen()} className="h-9 w-9">{isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</Button><Button type="button" size="sm" variant={lowPerformance ? "secondary" : "outline"} aria-pressed={lowPerformance} onClick={() => setLowPerformance((value) => !value)}>{lowPerformance ? "Low graphics" : "Standard graphics"}</Button></div>
              {simulationId === "orbit" && <div className="absolute left-4 top-4 flex gap-2" role="group" aria-label="Choose an orbital body">{(["sun", "earth", "moon"] as const).map((body) => <Button key={body} type="button" size="sm" variant={focus === body ? "default" : "secondary"} onClick={() => setFocus(body)}>{body === "sun" ? "সূর্য" : body === "earth" ? "পৃথিবী" : "চাঁদ"}</Button>)}</div>}
            </section>
            <LabControlPanel settings={labSettings} onChange={changeLabSettings} narrating={narrating} narrationAvailable={narrationAvailable} onToggleNarration={() => setNarrating((value) => !value)} />
            <section className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-2 lg:grid-cols-[1fr_1.2fr]">
              <div><h2 className="text-lg font-bold text-foreground">{topic?.topic}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{focusText}</p><div className="mt-4"><h3 className="text-sm font-bold text-foreground">মডেলের অংশ</h3><ul className="mt-2 space-y-2">{topic?.parts.map((part) => <li key={part.label} className="border-l-2 border-primary/40 py-1 pl-3"><span className="text-xs font-semibold text-foreground">{part.label}</span><span className="block text-xs leading-relaxed text-muted-foreground">{part.function}</span></li>)}</ul></div><p className="mt-3 border-l-2 border-accent py-1 pl-3 text-xs leading-relaxed text-muted-foreground">{topic?.limitation}</p></div>
              <div className="grid gap-5 sm:grid-cols-2">
                {simulationId === "counting" && <label className="block text-sm font-semibold">বল সংখ্যা: {count}<input aria-label="বল সংখ্যা" type="range" min={1} max={10} step={1} value={count} onChange={(event) => setCount(Number(event.target.value))} className="mt-3 w-full accent-primary" /></label>}
                {simulationId === "fractions" && <><label className="block text-sm font-semibold">মোট সমান ভাগ: {denominator}<input aria-label="মোট সমান ভাগ" type="range" min={2} max={8} step={1} value={denominator} onChange={(event) => { const value = Number(event.target.value); setDenominator(value); setNumerator((current) => clampFractionNumerator(current, value)); }} className="mt-3 w-full accent-primary" /></label><label className="block text-sm font-semibold">নির্বাচিত ভাগ: {numerator}/{denominator}<input aria-label="নির্বাচিত ভাগ" type="range" min={0} max={denominator} step={1} value={numerator} onChange={(event) => setNumerator(Number(event.target.value))} className="mt-3 w-full accent-primary" /></label></>}
                {simulationId === "orbit" && <label className="block"><span className="flex items-center justify-between gap-2 text-sm font-semibold text-foreground"><span>কক্ষপথের ব্যাসার্ধ</span><span>{radius.toFixed(1)}</span></span><input type="range" min={2.2} max={4.5} step={0.1} value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="mt-3 w-full accent-primary" /></label>}
                <label className="block"><span className="flex items-center justify-between gap-2 text-sm font-semibold text-foreground"><span>চলনের গতি</span><span>{speed.toFixed(1)}×</span></span><input type="range" min={0.2} max={1.8} step={0.1} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="mt-3 w-full accent-primary" /></label>
                {simulationId === "geometry" && <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold text-foreground">আকৃতি</p><div className="flex flex-wrap gap-2">{([ ["cube", "ঘনক"], ["sphere", "গোলক"], ["cylinder", "সিলিন্ডার"], ["cone", "শঙ্কু"] ] as const).map(([id, label]) => <Button key={id} type="button" size="sm" variant={solid === id ? "default" : "outline"} onClick={() => setSolid(id)}>{label}</Button>)}</div></div>}
              </div>
            </section>
          </>
        ) : (
          <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8" aria-label="Self practice prompt">
            <p className="text-xs font-semibold text-muted-foreground">নিজে Practice · {topic?.subject} / {topic?.chapter}</p>
            <h2 className="text-xl font-bold text-foreground">{topic?.topic} নিয়ে নিজের পর্যবেক্ষণ লিখো</h2>
            <Textarea value={practiceDraft} onChange={(event) => setPracticeDraft(event.target.value)} rows={5} placeholder="তোমার দেখা বিষয়টি লিখো" aria-label="নিজের পর্যবেক্ষণ" />
            <Button type="button" onClick={savePracticeNote} disabled={!practiceDraft.trim()}>পর্যবেক্ষণ সেভ করো</Button>
            {practiceNotes.filter((note) => note.topic === topic?.topic).map((note) => <article key={note.id} className="border-b border-border py-3"><p className="text-xs font-semibold text-muted-foreground">{new Date(note.createdAt).toLocaleDateString("bn-BD")}</p><p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{note.note}</p><Button type="button" variant="ghost" size="sm" className="mt-1 text-destructive" onClick={() => setPracticeNotes((current) => current.filter((entry) => entry.id !== note.id))}>মুছে ফেলো</Button></article>)}
            <p className="text-sm leading-relaxed text-muted-foreground">{topic?.explanation}</p>
            <Button type="button" onClick={() => setStudyMode("workspace")}>3D Workspace-এ ফিরে যাও</Button>
          </section>
        )}
      </main>}
    </AppLayout>
  );
};

export default EducationLabPage;