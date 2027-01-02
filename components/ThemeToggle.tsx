"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";
type Language = "fr" | "en" | "ar" | "es" | "zh";
const KEY = "ugc_growth_theme";
const EVENT = "ugc-theme";
const labels = {
  fr: { group: "Apparence", light: "Clair", dark: "Sombre" },
  en: { group: "Appearance", light: "Light", dark: "Dark" },
  ar: { group: "المظهر", light: "فاتح", dark: "داكن" },
  es: { group: "Apariencia", light: "Claro", dark: "Oscuro" },
  zh: { group: "外观", light: "浅色", dark: "深色" },
} satisfies Record<Language, { group: string; light: string; dark: string }>;

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(EVENT));
}

// The root layout applies the saved preference once, across all routes.
export function ThemePreference() {
  useEffect(() => {
    try {
      applyTheme(localStorage.getItem(KEY) === "dark" ? "dark" : "light");
    } catch {
      applyTheme(readTheme());
    }
    function onStorage(event: StorageEvent) {
      if (event.key === KEY || event.key === null) {
        applyTheme(event.newValue === "dark" ? "dark" : "light");
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}

export default function ThemeToggle({ compact = false, language = "fr" }: { compact?: boolean; language?: Language }) {
  const [theme, setTheme] = useState<Theme>("light");
  const t = labels[language];

  useEffect(() => {
    function sync() { setTheme(readTheme()); }
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  function selectTheme(next: Theme) {
    applyTheme(next);
    try { localStorage.setItem(KEY, next); } catch {}
    setTheme(next);
  }

  return (
    <div role="group" aria-label={t.group} className={`ugc-theme-choices${compact ? " ugc-theme-choices-compact" : ""}`}>
      {(["light", "dark"] as const).map(option => (
        <button
          key={option}
          type="button"
          className="ugc-theme-choice"
          aria-pressed={theme === option}
          aria-label={t[option]}
          title={t[option]}
          onClick={() => selectTheme(option)}
        >
          <span aria-hidden="true" className="ugc-theme-symbol">{option === "light" ? "☀" : "☾"}</span>
          {!compact && <span>{t[option]}</span>}
        </button>
      ))}
    </div>
  );
}
