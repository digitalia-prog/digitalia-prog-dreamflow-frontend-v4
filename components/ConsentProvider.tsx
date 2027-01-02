"use client";

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { COOKIE_VERSION } from "@/lib/legalConfig";

const KEY = "ugc_growth_consent_v1";
const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
type Choice = { version: string; externalMedia: boolean; at: number };
const Context = createContext({ externalMedia: false, openPreferences: () => {} });
export function useMediaConsent() { return useContext(Context); }

// Local files and same-origin assets do not connect to media platforms.
export function mediaAllowed(src: string | null | undefined, externalMedia: boolean): boolean {
  if (!src) return false;
  try {
    const url = new URL(src, typeof window === "undefined" ? "https://www.ugcgrowth.io" : window.location.origin);
    if (url.protocol === "blob:" || url.protocol === "data:") return true;
    if (!["http:", "https:"].includes(url.protocol)) return false;
    return externalMedia || url.origin === (typeof window === "undefined" ? "https://www.ugcgrowth.io" : window.location.origin);
  } catch { return false; }
}

export function MediaConsentNotice() {
  const { openPreferences } = useMediaConsent();
  return <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/75">
    <p>Les aperçus externes sont désactivés. Vos analyses et les fichiers locaux restent disponibles.</p>
    <p className="mt-1 text-xs text-white/55">External previews are disabled. Analyses and local files remain available.</p>
    <button type="button" className="mt-3 text-violet-300 underline underline-offset-4" onClick={openPreferences}>Préférences de confidentialité / Privacy preferences</button>
  </div>;
}

export default function ConsentProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    function refresh() {
      try {
        const c = JSON.parse(localStorage.getItem(KEY) || "null") as Choice | null;
        const age = c ? Date.now() - c.at : Infinity;
        setChoice(c && c.version === COOKIE_VERSION && typeof c.externalMedia === "boolean" && Number.isFinite(c.at) && age >= 0 && age < MAX_AGE ? c : null);
      } catch { setChoice(null); }
      setHydrated(true);
    }
    refresh();
    // Reload on cross-tab changes to stop third-party scripts already installed.
    const sync = (event: StorageEvent) => { if (event.key === KEY || event.key === null) window.location.reload(); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function save(externalMedia: boolean) {
    const next = { version: COOKIE_VERSION, externalMedia, at: Date.now() };
    let stored = false;
    try { localStorage.setItem(KEY, JSON.stringify(next)); stored = true; } catch {}
    const withdraw = choice?.externalMedia === true && !externalMedia;
    setChoice(next); setOpened(false);
    if (withdraw) {
      // Remove scripts already loaded in this document, even if persistence fails.
      if (!stored) { try { localStorage.removeItem(KEY); } catch {} }
      window.location.reload();
    }
  }
  return <Context.Provider value={{ externalMedia: choice?.externalMedia === true, openPreferences: () => setOpened(true) }}>
    {children}
    {hydrated && (opened || !choice) && <aside aria-label="Préférences de confidentialité / Privacy preferences" className="fixed inset-x-3 bottom-4 z-[9999] max-h-[85vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#151521] p-5 text-white shadow-2xl sm:left-auto sm:right-6 sm:max-w-xl">
      <h2 className="text-base font-semibold">Votre confidentialité / Your privacy</h2>
      <p className="mt-2 text-sm leading-6 text-white/75">Les données de session et préférences essentielles font fonctionner UGC Growth. Les lecteurs et aperçus de plateformes externes sont facultatifs : ils peuvent transmettre votre adresse IP et déposer des traceurs. Ils restent bloqués sans votre accord.</p>
      <p className="mt-2 text-xs leading-5 text-white/65">Essential storage supports the service. Optional third-party video players and previews may share your IP address and use trackers; they are off unless you agree.</p>
      <Link href="/cookies" className="mt-2 inline-block text-xs text-violet-300 underline">Détails / Cookie policy</Link>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => save(false)} className="rounded-xl border border-violet-400/50 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-100 hover:bg-violet-500/20">Tout refuser / Reject all</button>
        <button type="button" onClick={() => save(true)} className="rounded-xl border border-violet-400/50 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-100 hover:bg-violet-500/20">Tout accepter / Accept all</button>
      </div>
      {opened && choice && <button type="button" onClick={() => setOpened(false)} className="mt-3 text-xs text-white/70 underline">Fermer / Close</button>}
    </aside>}
  </Context.Provider>;
}
