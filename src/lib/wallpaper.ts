export type Wallpaper = { id: string; label: string; css: string; dark?: boolean };

export const WALLPAPERS: Wallpaper[] = [
  { id: "default", label: "Default", css: "" },
  { id: "aurora", label: "Aurora", css: "linear-gradient(135deg,#0f172a 0%,#1e3a8a 40%,#7c3aed 100%)", dark: true },
  { id: "sunset", label: "Sunset", css: "linear-gradient(135deg,#ff9a9e 0%,#fad0c4 50%,#fbc2eb 100%)" },
  { id: "ocean", label: "Ocean", css: "linear-gradient(135deg,#0c4a6e 0%,#0891b2 50%,#22d3ee 100%)" },
  { id: "forest", label: "Forest", css: "linear-gradient(135deg,#052e16 0%,#166534 60%,#84cc16 100%)", dark: true },
  { id: "peach", label: "Peach", css: "linear-gradient(135deg,#fed7aa 0%,#fca5a5 50%,#f472b6 100%)" },
  { id: "galaxy", label: "Galaxy", css: "linear-gradient(135deg,#0b1120 0%,#312e81 50%,#c026d3 100%)", dark: true },
  { id: "mint", label: "Mint", css: "linear-gradient(135deg,#ecfeff 0%,#a7f3d0 50%,#67e8f9 100%)" },
  { id: "candy", label: "Candy", css: "linear-gradient(135deg,#fde68a 0%,#fca5a5 50%,#a78bfa 100%)" },
];

const KEY = "ssc-wallpaper";

export const getWallpaper = () => localStorage.getItem(KEY) || "default";

export const applyWallpaper = (id: string) => {
  const wp = WALLPAPERS.find((w) => w.id === id) || WALLPAPERS[0];
  localStorage.setItem(KEY, wp.id);
  const body = document.body;
  if (wp.css) {
    body.style.backgroundImage = wp.css;
    body.style.backgroundAttachment = "fixed";
    body.style.backgroundSize = "cover";
  } else {
    body.style.backgroundImage = "";
  }
};
