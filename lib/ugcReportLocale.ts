// UGC_AUTO_REPORT_LOCALE_V190 — source-language speech and evidence remain unchanged.
export type ReportLocale = "fr" | "en-US" | "en-GB" | "es" | "ar" | "zh";
const KEY="ugc-growth:locale";
export const REPORT_LANGUAGES: Record<ReportLocale,string>={fr:"French","en-US":"American English","en-GB":"British English",es:"Spanish",ar:"Arabic",zh:"Chinese"};
export const UPLOAD_LANGUAGE_LABELS: Record<ReportLocale,string>={fr:"Français","en-US":"Anglais US","en-GB":"Anglais UK",es:"Espagnol",ar:"Arabe",zh:"Chinois"};
export function supportedLocale(raw:unknown): ReportLocale | undefined {
  if(typeof raw!=="string") return undefined;
  const s=raw.trim().toLowerCase().replace(/_/g,"-");
  if(s==="en-gb" || s==="en-uk")return "en-GB";
  if(/^en(?:-|$)/.test(s))return "en-US";
  for(const l of ["fr","es","ar","zh"] as const) if(s===l||s.startsWith(l+"-")) return l;
  return undefined;
}
export function chooseLocale(languages:readonly string[]):ReportLocale {
  for(const lang of languages){const value=supportedLocale(lang);if(value)return value;}
  return "en-US";
}
export function localeFromHeader(header:string|null):ReportLocale {
  const choices=(header||"").split(",").map((part,i)=>{const [tag,...params]=part.trim().split(";");const quality=params.find(x=>/^\s*q\s*=/.test(x));const q=quality?Number(quality.split("=")[1]):1;return {tag,q,i};}).filter(x=>Number.isFinite(x.q)&&x.q>0&&x.q<=1).sort((a,b)=>b.q-a.q||a.i-b.i);
  return chooseLocale(choices.map(x=>x.tag));
}
export function readPreferredLocale():ReportLocale {
  if(typeof window==="undefined")return "en-US";
  try {const saved=supportedLocale(window.localStorage.getItem(KEY));if(saved)return saved;}catch{}
  return chooseLocale(window.navigator.languages?.length?window.navigator.languages:[window.navigator.language]);
}
export function savePreferredLocale(value:ReportLocale){try{window.localStorage.setItem(KEY,value);}catch{}}
export function localeFromUploadLabel(value:string):ReportLocale|undefined {
  return (Object.keys(UPLOAD_LANGUAGE_LABELS) as ReportLocale[]).find(k=>UPLOAD_LANGUAGE_LABELS[k]===value);
}
