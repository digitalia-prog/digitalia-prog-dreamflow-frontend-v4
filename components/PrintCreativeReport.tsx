"use client";

// Browser PDF preserves Unicode and RTL text, unlike default Latin-only PDF fonts.
// No upload, no remote service, no HTML interpolation of ad or model content.
export default function PrintCreativeReport({ result, name }: { result: unknown; name: string }) {
  function print() {
    const win = window.open("", "_blank", "popup,width=900,height=800");
    if (!win) { window.alert("Autorisez les fenêtres contextuelles pour exporter le rapport."); return; }
    win.opener = null;
    const doc = win.document;
    doc.documentElement.setAttribute("translate", "no");
    doc.documentElement.classList.add("notranslate");
    doc.title = "UGC Growth - " + name;
    const style = doc.createElement("style");
    style.textContent = `@page{size:A4;margin:17mm} body{font:11pt/1.5 system-ui,sans-serif;color:#202033;margin:20px;max-width:850px} h1{font-size:23pt;color:#302352;margin:0 0 10px} h2{font-size:13pt;color:#4c397c;margin:22px 0 6px;border-bottom:1px solid #ded9e8;padding-bottom:4px;break-after:avoid} p{white-space:pre-wrap;overflow-wrap:anywhere;margin:7px 0} small{color:#555} button{padding:9px 14px;margin-bottom:15px}@media print{button{display:none}body{margin:0;max-width:none}}`;
    doc.head.appendChild(style);
    function add(tag: string, value: string) {
      const el = doc.createElement(tag); el.textContent = value; el.dir = "auto"; doc.body.appendChild(el); return el;
    }
    const button = doc.createElement("button"); button.textContent = "Imprimer / enregistrer en PDF";
    button.onclick = () => win.print(); doc.body.appendChild(button);
    add("h1", "UGC Growth · Rapport d’intelligence créative"); add("p", name);
    add("small", "Observations IA et transcription automatique. Les performances non importées ne sont pas mesurées.");
    const r = result && typeof result === "object" ? result as Record<string, any> : {};
    function section(label: string, value: unknown) {
      const items = (Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === "string" && v.trim().length > 0);
      if (!items.length) return;
      add("h2", label); for (const item of items) add("p", item);
    }
    for (const [label,key] of [["Plateforme","platform"],["Mode d’analyse","analysisMode"],["Résumé","summary"],["Accroche","hook"],["Structure","structure"],["Angle marketing","angle"],["Psychologie publicitaire","psychology"],["Procédés créatifs","whyItWorks"],["Forces","strengths"],["Faiblesses","weaknesses"],["Idées créatives","recreateIdeas"],["Accroches alternatives","similarHooks"],["Angles alternatifs","similarAngles"],["Brief de script","scriptPrompt"],["Transcription automatique","transcript"]]) section(label,r[key]);
    const d = r.diagnosticV15 || {};
    section("Objectif déclaré",d.objective); section("Diagnostic unifié",d.synopsis); section("CTA / source",[d.ctaType,d.ctaEvidence]); section("Constats sourcés",d.facts); section("Recommandations",d.recommendations);
    if (Array.isArray(d.tests)) for (const t of d.tests) {
      const e=t?.verifiedEvidence;
      section("Variante " + String(t?.variant || ""),[t?.change,t?.whatToObserve,e?.excerpt ? `Source : ${e.source || ""} ${e.timecode || ""}\n${e.excerpt}` : "Preuve horodatée non confirmée."]);
    }
    if (Array.isArray(r.visualTimeline)) section("Captures IA échantillonnées",r.visualTimeline.map((v:any)=>`${v.timecode || ""} — ${v.observation || ""}`));
    if (Array.isArray(r.transcriptSegments)) section("Segments de transcription",r.transcriptSegments.map((v:any)=>`${v.start}–${v.end} s — ${v.text || ""}`));
    section("Limites",d.limitations); section("Contrôle qualité IA",r.qualityReview?.notes);
    add("p","Les mesures de variation de pixels ne sont pas une courbe de rétention. Le rapport n'inclut pas les statistiques de campagne importées séparément.");
    win.focus();
  }
  return <button type="button" onClick={print} className="my-3 rounded-xl border border-violet-400/40 px-4 py-2 text-sm text-violet-200 hover:bg-violet-500/10">Exporter le rapport en PDF</button>;
}
