"use client";
import { useEffect, useState } from "react";
type Theme = "light" | "dark";
const KEY = "ugc_growth_theme";
export function ThemePreference() {
  useEffect(() => {
    try { document.documentElement.dataset.theme = localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch {}
    window.dispatchEvent(new Event("ugc-theme"));
  }, []);
  return null;
}
export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    function sync() { setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light"); }
    let initial: Theme = "light";
    try { if (localStorage.getItem(KEY) === "dark") initial = "dark"; } catch {}
    document.documentElement.dataset.theme = initial;
    sync();
    const update = (event: StorageEvent) => { if (event.key === KEY) { document.documentElement.dataset.theme = event.newValue === "dark" ? "dark" : "light"; sync(); } };
    window.addEventListener("ugc-theme", sync);
    window.addEventListener("storage", update);
    return () => { window.removeEventListener("ugc-theme", sync); window.removeEventListener("storage", update); };
  }, []);
  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch {}
    setTheme(next);
    window.dispatchEvent(new Event("ugc-theme"));
  }
  return <button type="button" onClick={toggle} aria-label={theme === "light" ? "Activer le thème sombre" : "Activer le thème clair"} title={theme === "light" ? "Thème sombre" : "Thème clair"} className="ugc-theme-toggle inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white/80 transition hover:bg-white/10">
    <span aria-hidden="true" className="text-base leading-none">{theme === "light" ? "☾" : "☀"}</span>{!compact && <span>{theme === "light" ? "Sombre" : "Clair"}</span>}
  </button>;
}
