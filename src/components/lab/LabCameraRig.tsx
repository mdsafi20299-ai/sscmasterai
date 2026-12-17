import { useFrame, useThree } from "@react-three/fiber";
import { labCameraPosition, type LabStyle } from "@/lib/labControls";

/** Moves the camera for the 2D (flat, fixed) and 4D (slow circling) styles; 3D leaves it to the student's touch. */
export default function LabCameraRig({ style, topDown, paused }: { style: LabStyle; topDown: boolean; paused: boolean }) {
  const camera = useThree((state) => state.camera);
  useFrame((state, delta) => {
    if (style === "3d" || (style === "4d" && paused)) return;
    const angle = Math.atan2(camera.position.z, camera.position.x) + delta * 0.3;
    const next = labCameraPosition(style, camera.position.length(), { topDown, angle, time: state.clock.elapsedTime });
    if (!next) return;
    camera.position.set(next[0], next[1], next[2]);
    camera.lookAt(0, 0, 0);
  });
  return null;
}
