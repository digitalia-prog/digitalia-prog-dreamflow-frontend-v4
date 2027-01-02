"use client";

import {useState} from "react";
import {mediaAllowed, useMediaConsent} from "@/components/ConsentProvider";
import {safeSourceUrl, safeThumbnailDataUrl, type RecentCreative} from "@/lib/recentCreatives";

export function platformName(platform: string) {
  const value = (platform || "").toLowerCase();
  if (value.includes("meta") || value.includes("facebook")) return "Meta";
  if (value.includes("instagram")) return "Instagram";
  if (value.includes("tiktok")) return "TikTok";
  if (value.includes("youtube")) return "YouTube";
  return platform || "Créative";
}

const platformColors: Record<string,string> = {
  Instagram: "bg-gradient-to-tr from-amber-400 via-pink-600 to-purple-600 text-white",
  YouTube: "bg-red-600 text-white",
  TikTok: "bg-[#101018] text-white",
  Meta: "bg-blue-600 text-white",
};

export function PlatformBadge({platform}: {platform:string}) {
  const name = platformName(platform);
  return <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-[#11111d]/90 py-1 pl-1 pr-2.5 text-[10px] font-semibold text-white/90 shadow-sm backdrop-blur-md">
    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${platformColors[name] || "bg-violet-500/30 text-violet-200"}`}>
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {name === "Instagram" ? <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor"/></> :
         name === "YouTube" ? <><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></> :
         name === "TikTok" ? <path d="M14 4v11a4.5 4.5 0 1 1-4.5-4.5M14 4c.5 3 2 4.5 5.5 5" strokeWidth="2.5"/> :
         name === "Meta" ? <path d="M12 12c-2.2-4.4-3.5-6-5.8-6C3.4 6 2 9.5 2 13.5c0 3 1 4.5 3 4.5 2.7 0 4.2-3.4 7-8 2.1-3.3 3.8-4 5.5-4C20.3 6 22 9.6 22 13.5c0 3-1 4.5-3 4.5-2.4 0-3.8-3.1-7-8" strokeWidth="2"/> :
         <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></>}
      </svg>
    </span>
    <span className="truncate">{name}</span>
  </span>;
}

function youtubeThumbnail(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const id = host === "youtu.be" ? url.pathname.split("/")[1] :
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host) ?
      url.searchParams.get("v") || url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1] : "";
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  } catch { return ""; }
}

export function CreativePreview({creative,playable=false}: {creative:RecentCreative;playable?:boolean}) {
  const {externalMedia} = useMediaConsent();
  const direct = safeSourceUrl(creative.creativeUrl);
  const isImage = creative.creativeType === "image" || /\.(png|jpe?g|webp|gif|avif)([?#]|$)/i.test(direct);
  const videos = mediaAllowed(direct, externalMedia) && !isImage && creative.creativeType !== "audio" ? direct : "";
  const sources = [...new Set([safeThumbnailDataUrl(creative.thumbnailDataUrl),safeSourceUrl(creative.thumbnailUrl || ""),isImage ? direct : "",youtubeThumbnail(creative.sourceUrl)].filter(url => mediaAllowed(url, externalMedia)))];
  const [failed,setFailed] = useState<string[]>([]);
  const [loaded,setLoaded] = useState<string>("");
  const fail = (url:string) => setFailed(previous => previous.includes(url) ? previous : [...previous,url]);
  const image = sources.find(url => !failed.includes(url)) || "";
  const video = videos && !failed.includes(videos) && (playable || !image) ? videos : "";
  const showImage = image && !video;
  const isScript = creative.kind === "scripts";
  const isAudio = creative.creativeType === "audio";
  const hasPreview = Boolean((showImage && loaded === image) || (video && loaded === video));
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#12131d]">
      {!hasPreview && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-violet-500/15 via-[#191b2b] to-fuchsia-500/10 px-4 pt-5 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-violet-200">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {isScript ? <><path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6M9 16h6"/></> :
             isAudio ? <path d="M3 11v2m4-6v10m5-14v18m5-14v10m4-6v2"/> :
             isImage ? <><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 6-5 4 3 4-5 4 5"/></> :
             <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></>}
          </svg>
        </span>
        <p className="text-xs font-medium text-white/75">{isScript ? "Script sauvegardé" : isAudio ? "Audio analysé" : (image || video) && !hasPreview ? "Chargement de l’aperçu…" : "Aperçu non disponible"}</p>
        {!isScript && !isAudio && !image && !video && <p className="text-[11px] text-white/45">{creative.result ? "Analyse conservée" : "Fiche conservée"}</p>}
      </div>}
      {showImage && <img key={image} src={image} alt={isImage ? "Créatif sauvegardé" : "Miniature de la vidéo"} loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={()=>setLoaded(image)} onError={()=>fail(image)} className={`absolute inset-0 h-full w-full object-contain transition duration-200 ${loaded === image ? "opacity-100" : "opacity-0"}`}/>}
      {video && <video key={video} src={video} poster={image || undefined} muted={!playable} playsInline controls={playable} preload="metadata" onLoadedData={()=>setLoaded(video)} onLoadedMetadata={(event)=>{if(playable) setLoaded(video); else {const player=event.currentTarget;if(Number.isFinite(player.duration) && player.duration>0.2) {try {player.currentTime=Math.min(0.5,player.duration/3);} catch { /* navigateur sans accès au timecode */ }}}}} onError={()=>fail(video)} onStalled={()=>{if(!playable)fail(video);}} className={`absolute inset-0 h-full w-full object-contain ${playable || loaded === video ? "opacity-100" : "opacity-0"}`}/>}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)]"><PlatformBadge platform={creative.platform}/></div>
    </div>
  );
}
