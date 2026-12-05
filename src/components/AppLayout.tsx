import { ReactNode } from "react";
import BottomNav from "./BottomNav";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";

const AppLayout = ({ children, wide = false, hideNav = false }: { children: ReactNode; wide?: boolean; hideNav?: boolean }) => {
  const { track } = useMusicPlayer();
  return (
    <div className={`app-shell min-h-screen w-full ${wide ? "max-w-7xl" : "max-w-md md:max-w-5xl xl:max-w-7xl"} mx-auto relative`}>
      <div className={track ? "pb-36 lg:pb-44" : "pb-20 lg:pb-28"}>{children}</div>
      {!hideNav && <BottomNav />}
    </div>
  );
};

export default AppLayout;
