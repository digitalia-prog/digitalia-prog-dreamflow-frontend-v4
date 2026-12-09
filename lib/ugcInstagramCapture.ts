// UGC Growth — clean Instagram metadata before display AND before model ingestion.
type Capture = { sourcePlatform?: string; platform?: string; sourceUrl?: string; advertiserName?: string; adText?: string; title?: string };
const compact = (v: unknown) => typeof v === "string" ? v.replace(/\s+/gu," ").trim().slice(0,20000) : "";
const handle = (v: unknown) => {const s=compact(v).replace(/^@/, ""); return /^[A-Za-z0-9._]{1,30}$/.test(s)&&!/^(?:profil|profile|instagram|accounts|unknown|reels?|p|tv|undefined)$/i.test(s)?s:"";};
const socialUi = /(?:aimé par|liked by|autres personnes|other people|voir la traduction|see translation|afficher les réponses|view (?:all )?replies|j’aime\s*répondre|j'aime\s*répondre|likes?\s*reply|commentaires? sur Facebook)/iu;
const tail = /\s+\d+\s*(?:min|h|j|sem|m|d|w)\s+(?:Voir la traduction|See translation|Pour vous|For you)(?:\s|$)/iu;
export function cleanInstagramCapture<T extends Capture>(capture:T):T {
  const platform=compact(capture.sourcePlatform||capture.platform).toLowerCase();
  let isInstagram=platform==="instagram";
  try {const host=new URL(capture.sourceUrl||"").hostname.toLowerCase();isInstagram ||= host==="instagram.com"||host.endsWith(".instagram.com");}catch{}
  if(!isInstagram)return capture;
  const raw=compact(capture.adText), title=compact(capture.title);
  // Profile OG metadata is not the selected publication, even in a post modal.
  const profileMeta = /(?:photos et vidéos Instagram|Instagram photos and videos|Voir les photos et vidéos Instagram|See Instagram photos and videos|\bfollowers\b.{0,70}\b(?:following|posts|publications|suivis)\b)/iu;
  if (profileMeta.test(raw) || profileMeta.test(title)) return {...capture,advertiserName:"",adText:"",title:""};
  let author=handle(capture.advertiserName), caption="";
  // Canonical OG wrapper: only capture the original quoted caption, not counters.
  const og=raw.match(/^\s*[\d.,\s]+[KMB]?\s*(?:likes?|j’aime|j'aime)\s*,\s*[\d.,\s]+[KMB]?\s*(?:comments?|commentaires?)\s*[-–—]\s*([A-Za-z0-9._]{1,30})\s+(?:on|le|el|am)\s+[^:]{1,100}:\s*["“]([\s\S]+)["”]\.?\s*$/iu);
  // Legacy extension's flattened article: use only an explicit author after the like header
  // AND a clear caption terminator. Otherwise discard the ambiguous text entirely.
  const legacy=raw.match(/(?:aimé par|liked by)\s+[^\s]+\s+(?:et|and)\s+[\d\s.,]+[KMB]?\s*(?:autres personnes|others?|other people)\s+([A-Za-z0-9._]{1,30})\s+([\s\S]+)$/iu);
  if(og){author=handle(og[1])||author;caption=og[2].trim();}
  else if(legacy){const end=legacy[2].search(tail);if(end>=0){author=handle(legacy[1])||author;caption=legacy[2].slice(0,end).trim();}}
  else if(!socialUi.test(raw))caption=raw;
  if(socialUi.test(caption))caption="";
  // Never send a duplicated title containing the caption or UI elements to the model.
  const safeTitle=/(?:sur|on) Instagram\s*:/iu.test(title)||socialUi.test(title)?"":title;
  return {...capture,advertiserName:author,adText:caption.slice(0,8000),title:safeTitle};
}
