"use client";
import { useState } from "react";
import { parseDelimited, type AdMetrics } from "@/lib/adniaAdsData";
import { AxisPlot, axisTop, finite, evidenceClock } from "@/components/VideoMeasuredChart";
// UGC_SHARED_EVIDENCE_V190 — campaign totals never masquerade as per-second performance.
const names = {spend:"Dépenses",revenue:"CA attribué",impressions:"Impressions",clicks:"Clics",conversions:"Conversions",ctr:"CTR",cpc:"CPC",cpm:"CPM",cpa:"CPA",roas:"ROAS"} as const;
const metrics: {key:keyof AdMetrics;unit:string}[]=[{key:"spend",unit:"money"},{key:"revenue",unit:"money"},{key:"impressions",unit:""},{key:"clicks",unit:""},{key:"conversions",unit:""},{key:"ctr",unit:"%"},{key:"cpc",unit:"money"},{key:"cpm",unit:"money"},{key:"cpa",unit:"money"},{key:"roas",unit:"×"}];
const timeMetrics=[{label:"Rétention réelle (%)",unit:"%",bounded:true},{label:"CTR (%)",unit:"%",bounded:false},{label:"CVR (%)",unit:"%",bounded:false},{label:"Clics (nombre)",unit:"",bounded:false},{label:"Conversions (nombre)",unit:"",bounded:false},{label:"Indice relatif fourni par la régie (0–100)",unit:"pts",bounded:true}];
export function parseTimedData(raw:string,bounded:boolean){
  const data=parseDelimited(raw);if(!data.headers.includes("second")||!data.headers.includes("value"))throw new Error("Colonnes exactes requises : second et value.");
  if(data.rows.length===0||data.rows.length>10000)throw new Error("Export vide ou supérieur à 10 000 mesures.");
  const seen=new Set<number>();const rows=data.rows.map(r=>{
    const parse=(v:string)=>{const s=String(v??"").trim().replace(",",".");if(!/^\d+(?:\.\d+)?$/.test(s))throw new Error("Mesure vide ou non numérique : corrigez le fichier, aucune valeur ne sera inventée.");return Number(s);};
    const second=parse(r.second),value=parse(r.value);if(!finite(second)||!finite(value)||second<0||value<0||(bounded&&value>100)||seen.has(second))throw new Error("Temps dupliqué ou mesure hors plage.");seen.add(second);return {second,value};
  });return rows.sort((a,b)=>a.second-b.second);
}
export default function AdMeasuredCharts({values,currency}: {values?:AdMetrics;currency:string;sourcePlatform:string;adKey?:string}) {
  const fmt=(n:number)=>new Intl.NumberFormat("fr-FR",{maximumSignificantDigits:5}).format(n);
  return <div translate="no" className="notranslate mt-4 space-y-4">
    <div className="rounded-xl border border-white/10 p-3">
      <h4 className="text-sm font-semibold text-white">Graphiques DATA · statistiques agrégées</h4>
      <p className="mt-1 text-xs text-white/55">{values?"Export confirmé manuellement. Chaque indicateur possède sa propre unité et sa propre échelle ; aucune évolution dans le temps n'est déduite des totaux.":"Données indisponibles : associez et confirmez la ligne de la publicité dans votre export CSV. Aucun chiffre n'est inventé."}</p>
      {values && <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map(m=>{const value=values?.[m.key],valid=finite(value)&&value>=0,top=valid?axisTop(value):undefined,unit=m.unit==="money"?currency:m.unit;
          return <div key={m.key} className="rounded-lg border border-white/10 bg-black/15 p-3 text-xs"><div className="flex justify-between gap-2 text-white/80"><strong>{names[m.key]}</strong><span>{valid?`${fmt(value)} ${unit}`:"N/D"}</span></div>
            <div className="relative mt-3 h-3 rounded bg-white/10">{top!==undefined&&valid&&<div className="h-full rounded bg-violet-400" style={{width:`${value/top*100}%`}}/>}</div>
            <div className="mt-1 flex justify-between text-[10px] text-white/55">{top!==undefined?<>{[0,top/4,top/2,top*3/4,top].map((n,i)=><span key={i}>{fmt(n)}</span>)}</>:<span>Échelle non disponible sans données</span>}</div>
          </div>;})}
      </div>}
    </div>

  </div>;
}

export function TimedAdChart({sourcePlatform,videoName,duration,currentSecond,onSeek}: {sourcePlatform:string;videoName?:string;duration?:number;currentSecond?:number;onSeek?:(n:number)=>void}) {
  const [kind,setKind]=useState(0),[points,setPoints]=useState<{second:number;value:number}[]>([]),[file,setFile]=useState(""),[confirmed,setConfirmed]=useState(false),[error,setError]=useState("");
  const metric=timeMetrics[kind];const actual=confirmed?points.filter(p=>!finite(duration)||p.second<=duration):[];
  const maximum=metric.bounded?100:actual.length?axisTop(actual.reduce((m,p)=>Math.max(m,p.value),0)):1;
  const fmt=(n:number)=>new Intl.NumberFormat("fr-FR",{maximumSignificantDigits:5}).format(n);
  async function importTime(f?:File){setConfirmed(false);setPoints([]);setError("");setFile("");if(!f)return;try{if(f.size>2_000_000)throw new Error("Export horodaté limité à 2 Mo.");setPoints(parseTimedData(await f.text(),metric.bounded));setFile(f.name);}catch(e){setError(e instanceof Error?e.message:"Export non lisible.");}}
  const currentValue=finite(currentSecond)?actual.find(p=>p.second===Math.floor(currentSecond))?.value:undefined;
  return (
    <div className="rounded-xl border border-white/10 p-3">
      <h4 className="text-sm font-semibold text-white">DATA · mesures horodatées de la vidéo</h4>
      <p className="my-2 text-xs text-white/55">Source créative : {sourcePlatform||"non renseignée"}. Import facultatif d'un export réel de la régie avec deux colonnes <code>second,value</code>. Ne pas utiliser les totaux de campagne, ni recopier une estimation depuis une image du graphique.</p>
      <select aria-label="Indicateur horodaté" value={kind} onChange={e=>{setKind(Number(e.target.value));setPoints([]);setFile("");setConfirmed(false);setError("");}} className="rounded-lg border border-white/15 bg-neutral-900 p-2 text-xs text-white">{timeMetrics.map((m,i)=><option key={i} value={i}>{m.label}</option>)}</select>
      <input key={kind} type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" aria-label="Importer les mesures horodatées" className="my-2 block w-full text-xs" onChange={e=>void importTime(e.target.files?.[0])}/>
      {error&&<p role="alert" className="text-xs text-red-300">{error}</p>}
      {points.length>0&&<label className="flex gap-2 text-xs text-white/80"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>Je confirme que {file} contient les mesures réelles de cette création {videoName?`(création : ${videoName})`:""}, aux secondes indiquées, dans l'unité sélectionnée.</span></label>}
      {confirmed&&points.length!==actual.length&&<p role="alert" className="text-xs text-amber-200">Mesures hors durée exclues : vérifiez la correspondance avec le média.</p>}
      {confirmed&&<p className="my-2 text-xs text-white/60">{actual.length} mesures importées · source déclarée par l'utilisateur, non vérifiée par API.</p>}
      <p className="my-2 text-sm tabular-nums text-violet-200">{finite(currentSecond)?`À ${evidenceClock(currentSecond)} : ${currentValue===undefined?"N/D — aucune mesure à cette seconde":`${fmt(currentValue)} ${metric.unit}`}`:"Aucune position sélectionnée"}</p>
      {metric.bounded||actual.length?<AxisPlot points={actual} duration={duration} currentSecond={currentSecond} onSeek={onSeek} max={maximum} unit={metric.unit} empty="Aucune mesure horodatée confirmée."/>:<p className="mt-4 rounded border border-white/10 p-4 text-xs text-white/55">Échelle et courbe indisponibles sans série de mesures réelle.</p>}
    </div>
  );
}
