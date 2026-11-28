import { ReactNode } from "react";
import BottomNav from "./BottomNav";

const AppLayout = ({ children, wide = false }: { children: ReactNode; wide?: boolean }) => {
  return (
    <div className={`min-h-screen bg-background ${wide ? "max-w-6xl" : "max-w-md"} mx-auto relative`}>
      <div className="pb-20">{children}</div>
      <BottomNav />
    </div>
  );
};

export default AppLayout;
