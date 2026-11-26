import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

if (localStorage.getItem("ssc-dark-mode") === "1") {
  document.documentElement.classList.add("dark");
}

createRoot(document.getElementById("root")!).render(<App />);
