// UGC Growth V1.9 — source observations are preserved; generated claims are filtered.
const causal = /(?<![\p{L}])(?:capt\p{L}*|attir\p{L}*|maintien\p{L}*|maintenant|renfor\p{L}*|crédibilis\p{L}*|favoris\p{L}*|suscit\p{L}*|stimul\p{L}*|augment\p{L}*|amélior\p{L}*|génér\p{L}*|garanti\p{L}*|engag\p{L}*|reten\p{L}*|provoqu\p{L}*|boost\p{L}*|increas\p{L}*|improv\p{L}*|driv\p{L}*|enhanc\p{L}*|retain\p{L}*|captur\p{L}*|build\p{L}*)(?![\p{L}])/iu;
const outcomes = /(?<![\p{L}])(?:attention|intérêt|curiosité|confiance|crédibilité|rétention|engagement|conversion\p{L}*|mémorisation|audience|spectateur\p{L}*|viewers?|trust|retention|interest|sales|clicks?)(?![\p{L}])/iu;
export function unsupportedEffect(value: string): boolean {
  return (causal.test(value) && outcomes.test(value)) || /permettant une compréhension|facilite la compréhension|pour asseoir|makes (?:it|the message) easier to understand|renforce la lisibilité/iu.test(value) || /(?<![\p{L}])(?:mémorable|memorable|attention[- ]grabbing|captivant\p{L}*|engaging)(?![\p{L}])/iu.test(value);
}
const norm = (v: unknown) => typeof v === "string" ? v.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim() : "";
export function verifiedVisualInvitation(cta: any, scenes: any[]) {
  if (!cta || !["explicit","implicit"].includes(cta.status) || cta.evidenceSource !== "visual") return null;
  const text = typeof cta.text === "string" ? cta.text.trim() : "";
  const key = norm(text);
  if (key.length < 10) return null;
  const matches = scenes.filter(s => s?.evidence === "observed" && typeof s.timecode === "string" && norm(s.observation).includes(key));
  const match = cta.timecode ? matches.find(s => s.timecode === cta.timecode) : matches.length === 1 ? matches[0] : null;
  return match ? { text, timecode: match.timecode as string } : null;
}
// Only exact quoted text from a sampled observation. An invitation is NOT automatically a viewer CTA.
export function findSampledInvitation(scenes: any[]) {
  const invitation = /\b(?:you should join us|join us|join our team|come join us|rejoignez[- ]nous|rejoins[- ]nous|viens nous rejoindre|ún(e|a)te a nosotros|join the team)\b/iu;
  for (const scene of scenes) {
    if (scene?.evidence !== "observed" || typeof scene.timecode !== "string" || typeof scene.observation !== "string") continue;
    for (const match of scene.observation.matchAll(/["“«]([^"”»]{5,250})["”»]/gu)) {
      if (invitation.test(match[1])) return {text:match[1],timecode:scene.timecode as string};
    }
  }
  return null;
}
export function sanitizeVisualReport(source: any): any {
  if (!source || typeof source !== "object" || !source.visualAnalysisAvailable) return source;
  const safe = {...source};
  for (const k of ["visualHook","pacing","proofAnalysis"]) {
    if (safe[k] && typeof safe[k].observation === "string" && unsupportedEffect(safe[k].observation)) {
      safe[k] = {...safe[k], observation:"", assessment:"", evidence:""};
    }
  }
  if (safe.ctaAnalysis?.status === "absent") safe.ctaAnalysis = {status:"unknown", evidenceSource:"none"};
  if (safe.ctaAnalysis?.evidenceSource === "visual" && ["explicit","implicit"].includes(safe.ctaAnalysis.status)) {
    const found = verifiedVisualInvitation(safe.ctaAnalysis, Array.isArray(safe.visualTimeline) ? safe.visualTimeline : []);
    safe.ctaAnalysis = found ? {...safe.ctaAnalysis, timecode:found.timecode, explanation:""} : {status:"unknown", evidenceSource:"none"};
  }
  const opening=Array.isArray(safe.visualTimeline)?safe.visualTimeline.find((v:any)=>v?.evidence==="observed" && typeof v.timestampSeconds==="number" && v.timestampSeconds<=3 && typeof v.observation==="string"):null;
  if (opening && !safe.visualHook?.observation) safe.visualHook={...safe.visualHook,observation:`[${opening.timecode}] ${opening.observation}`};
  const invitation=findSampledInvitation(Array.isArray(safe.visualTimeline)?safe.visualTimeline:[]);
  if (invitation && (!safe.ctaAnalysis?.text || safe.ctaAnalysis.status === "unknown")) safe.ctaAnalysis={status:"implicit",text:invitation.text,timecode:invitation.timecode,evidenceSource:"visual",explanation:"Invitation dans le contenu ; destinataire externe non confirmé."};
  if (Array.isArray(safe.priorityFixes)) safe.priorityFixes = safe.priorityFixes.filter((f: any) => f && !unsupportedEffect([f.diagnosis,f.action,f.test].join(" ")));
  return safe;
}
