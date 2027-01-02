/** Read only evidence and hypotheses already saved in a creative report. No generated scores. */
export type LabEvidence = { timecode: string; source: string; excerpt: string };
export type LabTest = { variant: string; hypothesis: string; change: string; measure: string; evidence?: LabEvidence };
export type LabReport = {
  hook: string; angle: string; structure: string; psychology: string[]; pacing: string;
  cta: string; evidence: LabEvidence[]; tests: LabTest[]; limitations: string[];
};
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function text(value: unknown): string { return typeof value === "string" ? value.trim() : ""; }
function strings(value: unknown): string[] { return Array.isArray(value) ? value.map(text).filter(Boolean).slice(0, 20) : []; }
function list(value: unknown): Record<string, unknown>[] { return Array.isArray(value) ? value.map(record) : []; }
function anchor(value: unknown): LabEvidence | undefined {
  const x = record(value); const timecode = text(x.timecode); const excerpt = text(x.excerpt);
  return timecode && excerpt ? {timecode, excerpt, source: text(x.source) || "Source non précisée"} : undefined;
}
export function readLabReport(value: unknown): LabReport {
  const r = record(value), diag = record(r.diagnosticV15), cta = record(r.ctaAnalysis);
  const review = record(r.qualityReview), integrity = record(r.dataIntegrity);
  const anchors = list(review.anchors).map(anchor).filter((x): x is LabEvidence => !!x);
  const visual = list(r.visualTimeline).flatMap(x => {
    const timecode = text(x.timecode), excerpt = text(x.evidence) || text(x.observation);
    return timecode && excerpt ? [{timecode, excerpt, source:"visual"}] : [];
  });
  const evidence = [...anchors, ...visual].filter((x,i,all) => all.findIndex(y=>y.timecode===x.timecode && y.excerpt===x.excerpt)===i).slice(0, 12);
  return {
    hook: text(r.hook) || text(record(r.visualHook).observation),
    angle: text(r.angle), structure: text(r.structure) || text(diag.synopsis),
    psychology: strings(r.psychology), pacing: text(record(r.pacing).observation),
    cta: [text(diag.ctaType) || text(cta.status), text(diag.ctaEvidence) || text(cta.text) || text(cta.explanation)].filter(Boolean).join(" — "),
    evidence,
    tests: list(diag.tests).map(x => ({
      variant: text(x.variant), hypothesis: text(x.hypothesis), change: text(x.change), measure: text(x.whatToObserve), evidence: anchor(x.verifiedEvidence),
    })).filter(x=>x.hypothesis || x.change).slice(0, 12),
    limitations: [...new Set([...strings(diag.limitations), ...strings(integrity.limitations)])].slice(0,20),
  };
}
export function labRegie(platform: string): string {
  const p = platform.toLowerCase().trim();
  if (/^(meta|facebook|instagram)( |$)/.test(p)) return "Meta Ads";
  if (/^tiktok( |$)/.test(p)) return "TikTok Ads";
  if (/^(youtube|google)( |$)/.test(p)) return "Google Ads";
  return "";
}
