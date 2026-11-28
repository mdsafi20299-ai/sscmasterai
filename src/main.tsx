import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initializeShellTheme } from "./lib/shellTheme";

if (localStorage.getItem("ssc-dark-mode") === "1") {
  document.documentElement.classList.add("dark");
}
initializeShellTheme();

createRoot(document.getElementById("root")!).render(<App />);
