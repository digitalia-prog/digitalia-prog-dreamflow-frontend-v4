"use client";
import {useState} from "react";
import Link from "next/link";
import {getRecentCreatives} from "@/lib/recentCreatives";
import CookieControls from "@/components/CookieControls";
export default function PrivacyCenter() {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  async function exportLibrary() {
    setBusy(true);setMessage("");
    try {
      const library = await getRecentCreatives();
      const url = URL.createObjectURL(new Blob([JSON.stringify({exportedAt:new Date().toISOString(),library},null,2)],{type:"application/json"}));
      const link = document.createElement("a"); link.href=url; link.download="ugc-growth-library.json"; link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage("Export de la bibliothèque préparé.");
    } catch { setMessage("Export impossible. Reconnectez-vous et réessayez."); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto max-w-3xl space-y-6 text-white">
    <h1 className="text-3xl font-bold">Confidentialité / Privacy center</h1>
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="font-semibold">Exporter votre bibliothèque</h2><p className="text-sm text-white/70">Téléchargez les analyses et fiches sauvegardées de votre compte au format JSON. Ce fichier n’est pas un export complet de toutes les données personnelles du service.</p><button disabled={busy} onClick={exportLibrary} className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold disabled:opacity-50">{busy?"Export…":"Exporter (JSON)"}</button><p role="status" className="text-sm text-white/70">{message}</p></div>
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="font-semibold">Accès, rectification et suppression</h2><p className="text-sm text-white/70">Vous pouvez supprimer vos fiches individuelles dans la bibliothèque. Pour une copie complète, une rectification ou la suppression de votre compte et des données associées, envoyez une demande « Confidentialité » via le formulaire. Votre identité sera vérifiée avant tout effacement irréversible.</p><p><Link className="text-violet-300 underline" href="/feedback">Exercer mes droits / Submit a privacy request</Link> · <Link className="text-violet-300 underline" href="/dashboard/library">Bibliothèque</Link></p></div>
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5"><h2 className="font-semibold">Cookies et médias externes</h2><CookieControls/></div>
    <Link className="text-violet-300 underline" href="/privacy">Politique de confidentialité / Privacy policy</Link>
  </section>;
}
