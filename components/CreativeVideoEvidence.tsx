"use client";
import { mediaAllowed, MediaConsentNotice, useMediaConsent } from "@/components/ConsentProvider";
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { TimedAdChart } from "@/components/AdMeasuredCharts";
import VideoMeasuredChart, { evidenceClock, finite, type MeasuredSample } from "@/components/VideoMeasuredChart";
import VideoIntelligenceTimeline, { type VisualMoment, type SpeechMoment } from "@/components/VideoIntelligenceTimeline";
// UGC_SHARED_EVIDENCE_V190 — one player / measured graph / evidence timeline for every video source.
type Evidence = {
  analysisMode?:string;transcript?:string;transcriptSegments?:SpeechMoment[];visualTimeline?:VisualMoment[];visualAnalysisAvailable?:boolean;
  durationSeconds?:number;videoIntelligenceV16?:{samples?:MeasuredSample[];durationSeconds?:number;coverageSeconds?:number;limitations?:string[];videoWidth?:number|null;videoHeight?:number|null;frameRate?:number|null}|null;
};
export function youtubeIdFromUrl(raw: string): string | undefined {
  try { const u=new URL(raw); const h=u.hostname.toLowerCase();
    const id=h==="youtu.be"?u.pathname.split("/")[1]:h==="youtube.com"||h.endsWith(".youtube.com")?u.searchParams.get("v")||u.pathname.match(/\/(?:shorts|embed|live)\/([^/]+)/)?.[1]:undefined;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id)?id:undefined;
  } catch {return undefined;}
}
export function directVideoUrl(raw:string):string|undefined {
  try {const u=new URL(raw);return u.protocol==="https:" && /\.(mp4|webm|mov|m4v|ogg)$/i.test(u.pathname)?raw:undefined;}catch{return undefined;}
}
export function diagnosticSource(result:Evidence) {
  if(result.analysisMode==="image") return "Image fixe";
  const audio=Boolean(result.transcript?.trim());
  const visual=result.visualAnalysisAvailable===true && Boolean(result.visualTimeline?.some(s=>s.evidence==="observed" && s.observation?.trim()));
  return audio && visual ? "Audio + visuel" : audio ? "Transcription automatique seule" : visual ? "Captures visuelles seules" : "Métadonnées uniquement / sources insuffisantes";
}
export default function CreativeVideoEvidence({result,videoSrc,youtubeVideoId,onPlayerReady,seekRef,sourcePlatform="",videoName}: {
  result:Evidence;sourcePlatform?:string;videoName?:string;videoSrc?:string;youtubeVideoId?:string;onPlayerReady?:(ready:boolean)=>void;seekRef?:MutableRefObject<((n:number)=>void)|null>;
}) {
  const { externalMedia } = useMediaConsent();
  const mediaBlocked = youtubeVideoId ? !externalMedia : !!videoSrc && !mediaAllowed(videoSrc, externalMedia);
  const native=useRef<HTMLVideoElement>(null), mount=useRef<HTMLDivElement>(null), yt=useRef<any>(null);
  const readyCallback=useRef(onPlayerReady);
  useEffect(()=>{readyCallback.current=onPlayerReady;},[onPlayerReady]);
  const [ready,setReady]=useState(false),[second,setSecond]=useState(0),[length,setLength]=useState<number|undefined>(),[error,setError]=useState("");
  const [inspection,setInspection]=useState(0);

  useEffect(()=>{
    setReady(false);setSecond(0);setInspection(0);setLength(undefined);setError("");
    if(!externalMedia || !youtubeVideoId || !mount.current)return;
    const host=mount.current, w=window as any;
    let active=true, started=false, loaded=false, failed=false;
    if(!w.YT?.Player && !document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){
      const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;document.head.appendChild(script);
    }
    const init=()=>{
      if(!active || failed || started || !w.YT?.Player)return;
      started=true;
      const target=document.createElement("div");host.replaceChildren(target);
      try {yt.current=new w.YT.Player(target,{videoId:youtubeVideoId,width:"100%",height:"100%",playerVars:{playsinline:1,origin:window.location.origin,enablejsapi:1},events:{
        onReady:(e:any)=>{if(!active)return;loaded=true;setReady(true);setError("");const d=e.target?.getDuration?.();if(finite(d)&&d>0)setLength(d);},
        onError:()=>{if(!active)return;failed=true;loaded=false;setReady(false);setError("La source refuse la lecture intégrée ou la vidéo n’est plus disponible.");}
      }});}catch{failed=true;setReady(false);setError("Lecteur YouTube indisponible.");}
    };
    init();const timer=window.setInterval(()=>{init();if(!active||!loaded||failed)return;try{const t=yt.current?.getCurrentTime?.();if(finite(t))setSecond(t);const d=yt.current?.getDuration?.();if(finite(d)&&d>0)setLength(d);}catch{}},250);
    const timeout=window.setTimeout(()=>{if(active&&!loaded&&!failed)setError("Le lecteur ne répond pas encore. Ouvrez la source ou importez le MP4 original.");},15000);
    return()=>{active=false;window.clearInterval(timer);window.clearTimeout(timeout);try{yt.current?.destroy?.();}catch{}yt.current=null;host.replaceChildren();readyCallback.current?.(false);};
  },[youtubeVideoId,videoSrc,externalMedia]);
  // Native metadata may be loaded before the effect; re-check the real video element.
  useEffect(()=>{if(youtubeVideoId)return;const v=native.current;if(!v)return;const update=()=>{const ok=v.readyState>=1&&finite(v.duration)&&v.duration>0&&!v.error;setReady(ok);if(ok)setLength(v.duration);};update();v.addEventListener("loadedmetadata",update);v.addEventListener("durationchange",update);return()=>{v.removeEventListener("loadedmetadata",update);v.removeEventListener("durationchange",update);readyCallback.current?.(false);};},[youtubeVideoId,videoSrc,externalMedia]);
  const technical=result.videoIntelligenceV16;
  const measuredDuration=technical?.durationSeconds ?? result.durationSeconds;
  const differentDuration=finite(measuredDuration)&&measuredDuration>0&&finite(length)&&length>0&&Math.abs(length-measuredDuration)>Math.max(2,measuredDuration*0.05);
  const synchronized=ready&&!differentDuration&&!mediaBlocked;
  useEffect(()=>{readyCallback.current?.(synchronized);},[synchronized]);
  function seek(t:number){if(!synchronized||!finite(t)||t<0)return;const target=finite(length)?Math.min(length,t):t;
    try{if(youtubeVideoId){yt.current?.seekTo?.(target,true);}else if(native.current){native.current.currentTime=target;}else return;setSecond(target);}catch{setReady(false);setError("Navigation indisponible sur ce lecteur.");}
  }
  useEffect(()=>{if(!seekRef)return;seekRef.current=synchronized?seek:null;return()=>{seekRef.current=null;};});
  const duration=finite(measuredDuration)&&measuredDuration>0?measuredDuration:length;
  const position=synchronized?second:inspection;
  const inspect=(t:number)=>{if(synchronized)seek(t);else setInspection(Math.max(0,Math.min(duration??t,t)));};
  const measured=technical?.samples?.find(s=>s.second===Math.floor(position))?.changePercent;
  const scenes=result.visualAnalysisAvailable===true?(result.visualTimeline||[]).filter(s=>s.evidence==="observed"):[];
  return <section translate="no" className="notranslate space-y-4 rounded-2xl border border-violet-400/20 bg-black/20 p-4" aria-label="Lecteur et mesures de la vidéo">
    <h3 className="font-semibold text-white">Vidéo · lecteur, variation mesurée et preuves</h3>
    <div className="space-y-2 rounded-xl border border-violet-400/25 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{synchronized?"Lecture synchronisée":"Inspection des données (sans synchronisation vidéo)"}</strong><span className="font-mono text-lg text-violet-200">{evidenceClock(position)}</span></div>
      {finite(duration)&&duration>0&&<div className="flex items-center gap-2"><button type="button" className="rounded border border-white/20 px-2 py-1 text-xs" onClick={()=>inspect(Math.max(0,Math.floor(position)-1))}>−1 s</button><input aria-label="Seconde à examiner" type="range" min={0} max={Math.floor(duration)} step={1} value={Math.min(Math.floor(position),Math.floor(duration))} onChange={e=>inspect(Number(e.target.value))} className="min-w-0 flex-1 accent-violet-400"/><button type="button" className="rounded border border-white/20 px-2 py-1 text-xs" onClick={()=>inspect(Math.min(duration,Math.floor(position)+1))}>+1 s</button></div>}
    </div>
    <div className="grid min-w-0 gap-3 xl:grid-cols-2">
      <TimedAdChart key={`${sourcePlatform}:${videoName||videoSrc||youtubeVideoId||"unknown"}`} sourcePlatform={sourcePlatform} videoName={videoName} duration={duration} currentSecond={position} onSeek={finite(duration)&&duration>0?inspect:undefined}/>
    <div className="rounded-xl border border-white/10 p-3">
      <h4 className="text-sm font-semibold text-white">Graphique vidéo · variation visuelle</h4>
      <p className="text-sm tabular-nums text-violet-200">{evidenceClock(position)} · {finite(measured)?`${measured.toFixed(2)} %`:"N/D — aucune mesure à cette seconde"}</p>
      <VideoMeasuredChart samples={technical?.samples} durationSeconds={duration} currentSecond={position} onSeek={finite(duration)&&duration>0?inspect:undefined}/>
      <p className="text-xs text-white/55">Durée {finite(duration)?`${duration.toFixed(1)} s`:"non disponible"} · couverture technique {finite(technical?.coverageSeconds)?`${technical!.coverageSeconds} s`:"non mesurée"}{technical?.videoWidth&&technical?.videoHeight?` · ${technical.videoWidth} × ${technical.videoHeight}`:""}{technical?.frameRate?` · ${technical.frameRate} i/s`:""}</p>
      {technical?.limitations?.map((t,i)=><p key={i} className="mt-1 text-xs text-white/50">{t}</p>)}
    </div>
    </div>
    {mediaBlocked?<MediaConsentNotice/>:youtubeVideoId?<div ref={mount} className="aspect-video min-h-[200px] w-full overflow-hidden rounded-xl bg-black"/>:videoSrc?<video key={videoSrc} ref={native} src={videoSrc} controls playsInline preload="metadata" onTimeUpdate={e=>setSecond(e.currentTarget.currentTime)} onError={()=>{setReady(false);setError("Fichier non lisible depuis ce navigateur.");}} className="max-h-[460px] w-full rounded-xl bg-black"/>:<p className="text-xs text-white/55">Lecteur indisponible : la source n'a pas transmis de fichier vidéo lisible. Importez le MP4 original autorisé.</p>}
    {(videoSrc||youtubeVideoId)&&<p className="text-xs text-white/65">{synchronized?`Lecteur prêt · position ${evidenceClock(second)}`:differentDuration?"Durée différente du média analysé : synchronisation désactivée.":"Lecteur non synchronisé"}{error?` · ${error}`:""}</p>}
    <VideoIntelligenceTimeline scenes={scenes} speech={result.transcriptSegments} transcript={result.transcript} currentSecond={synchronized?second:undefined} onSeek={synchronized?seek:undefined}/>
    {!scenes.length&&!result.transcript?.trim()&&!(result.transcriptSegments||[]).length&&<p className="text-xs text-white/55">Aucune observation audio ou visuelle vérifiable à placer sur la chronologie.</p>}
  </section>;
}
