import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initializeColorMode } from "./lib/colorMode";
import { initializeShellTheme } from "./lib/shellTheme";
import { initializeUICustomization } from "./lib/uiCustomization";

initializeColorMode();
initializeShellTheme();
initializeUICustomization();

createRoot(document.getElementById("root")!).render(<App />);
