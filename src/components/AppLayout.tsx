import { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import BottomNav from "./BottomNav";
import DesktopSideNav from "./DesktopSideNav";
import { useMusicPlayer } from "@/contexts/MusicPlayerContext";

const AppLayout = ({ children, wide = false, hideNav = false }: { children: ReactNode; wide?: boolean; hideNav?: boolean }) => {
  const { track } = useMusicPlayer();
  const { pathname } = useLocation();
  // Home draws its own desktop sidebar; every other page gets the shared one on large screens.
  const sideNav = !hideNav && pathname !== "/";
  return (
    <div className={`app-shell min-h-screen w-full ${wide ? "max-w-7xl" : "max-w-md md:max-w-5xl xl:max-w-7xl"} mx-auto relative ${sideNav ? "app-has-desktop-nav lg:max-w-none lg:pl-[248px] lg:pr-6" : ""}`}>
      {sideNav && <DesktopSideNav />}
      <div className={track ? "pb-36 lg:pb-44" : "pb-20 lg:pb-28"}>{children}</div>
      {!hideNav && <BottomNav />}
    </div>
  );
};

export default AppLayout;
