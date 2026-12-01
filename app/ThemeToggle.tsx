"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";
export const THEME_KEY = "bill-splitter-theme";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  // The inline script in layout.tsx has already set data-theme; read it once mounted.
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage may be blocked; the theme still applies for this visit.
    }
  };

  const isDark = theme === "dark";
  return (
    <button
      className="ghost"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? "☀️ Light" : "🌙 Dark"}
    </button>
  );
}
