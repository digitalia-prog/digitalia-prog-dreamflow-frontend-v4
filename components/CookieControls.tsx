"use client";
import { useMediaConsent } from "@/components/ConsentProvider";
export default function CookieControls() {
  const {externalMedia, openPreferences} = useMediaConsent();
  return <div className="space-y-3"><p>Médias externes / External media: {externalMedia ? "Autorisés / Allowed" : "Bloqués / Blocked"}</p><button type="button" onClick={openPreferences} className="rounded-xl border border-violet-400/40 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-100">Gérer mes choix / Manage choices</button></div>;
}
