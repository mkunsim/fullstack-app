import { useState, useEffect } from "react";
import { Moon, Sun } from "lucide-react";

export default function DarkModeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("msitupath-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = saved ? saved === "dark" : prefersDark;
    setDark(initial);
    if (initial) {
      document.documentElement.classList.add("dark");
    }
  }, []);

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("msitupath-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("msitupath-theme", "light");
    }
  }, [dark]);

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setDark((d) => !d)}
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
      <span className="theme-toggle-label" aria-hidden="true">{dark ? "Light" : "Dark"}</span>
    </button>
  );
}