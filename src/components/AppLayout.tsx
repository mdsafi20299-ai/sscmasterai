import { ReactNode } from "react";
import BottomNav from "./BottomNav";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";

const AppLayout = ({ children, wide = false }: { children: ReactNode; wide?: boolean }) => {
  const { track } = useMusicPlayer();
  return (
    <div className={`app-shell min-h-screen w-full ${wide ? "max-w-7xl" : "max-w-md md:max-w-5xl xl:max-w-7xl"} mx-auto relative`}>
      <div className={track ? "pb-72" : "pb-20"}>{children}</div>
      <BottomNav />
    </div>
  );
};

export default AppLayout;
