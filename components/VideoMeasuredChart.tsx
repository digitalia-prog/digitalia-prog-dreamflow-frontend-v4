"use client";
// UGC_SHARED_EVIDENCE_V190 — absolute positions, no interpolation or invented zero.
export type MeasuredSample = { second: number; changePercent: number | null };
export const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export function evidenceClock(value: number) {
  const s = Math.max(0, Math.floor(value));
  return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
}
export function axisTop(value: number) {
  if (!finite(value) || value <= 0) return 1;
  const base = 10 ** Math.floor(Math.log10(value));
  return ([1,2,5,10].find(n => n*base >= value) || 10)*base;
}
export function AxisPlot({points, duration, max, unit, currentSecond, onSeek, empty}: {
  points: {second:number;value:number}[]; duration?:number; max:number; unit:string;
  currentSecond?:number; onSeek?:(n:number)=>void; empty:string;
}) {
  const values = points.filter(p => finite(p.second) && p.second >= 0 && finite(p.value) && p.value>=0 && p.value<=max);
  const known = finite(duration) && duration > 0 ? duration : undefined;
  const last = values.reduce((n,p)=>Math.max(n,p.second),0);
  const extent = Math.max(known || 0,last);
  const domain = extent || 1; // layout denominator only; no fabricated tick labels
  const ticks = extent > 0 ? Array.from({length:5},(_,i)=>extent*i/4) : values.length ? [0] : [];
  const fmt = (n:number)=>new Intl.NumberFormat("fr-FR",{maximumSignificantDigits:5}).format(n);
  return <div className="space-y-2">
    <div className="flex gap-2 pt-2">
      <div className="relative h-36 w-16 shrink-0 text-[10px] tabular-nums text-white/65">
        {[0,1,2,3,4].map(i=><span key={i} className="absolute right-0 whitespace-nowrap" style={{bottom:`${i*25}%`,transform:"translateY(50%)"}}>{fmt(max*i/4)}{unit ? ` ${unit}`:""}</span>)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-36 border-b border-l border-white/30">
          {[0,25,50,75,100].map(n=><div key={n} className="pointer-events-none absolute inset-x-0 border-t border-white/10" style={{bottom:`${n}%`}}/>)}
          {values.map((p,i)=><button type="button" key={`${p.second}-${i}`} disabled={!onSeek} onClick={()=>onSeek?.(p.second)} aria-label={`${evidenceClock(p.second)} : ${fmt(p.value)} ${unit}`} title={`${evidenceClock(p.second)} : ${fmt(p.value)} ${unit}`} className={`absolute bottom-0 w-1.5 rounded-t ${finite(currentSecond) && Math.abs(currentSecond-p.second)<0.5?"bg-fuchsia-300":"bg-violet-400"}`} style={{left:`${p.second/domain*100}%`,transform:p.second===0?"none":p.second===domain?"translateX(-100%)":"translateX(-50%)",height:p.value===0?"2px":`${p.value/max*100}%`}}/>)}
          {finite(currentSecond) && currentSecond>=0 && currentSecond<=domain && extent>0 && <div className="pointer-events-none absolute inset-y-0 border-l border-fuchsia-200" style={{left:`${currentSecond/domain*100}%`}}/>}
          {!values.length && <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs text-white/65">{empty}</div>}
        </div>
        <div className="relative mt-2 h-6 text-[10px] tabular-nums text-white/60">
          {ticks.map((v,i)=><span key={i} className="absolute whitespace-nowrap" style={{left:`${v/domain*100}%`,transform:i===0?"none":i===ticks.length-1?"translateX(-100%)":"translateX(-50%)"}}>{extent<4&&v%1!==0?`${v.toFixed(2)} s`:evidenceClock(v)}</span>)}
          {!ticks.length && <span>Temps non disponible</span>}
        </div>
      </div>
    </div>
    <p className="text-[11px] text-white/50">Axe horizontal : temps vidéo. Un repère de valeur nulle est une mesure de 0 ; une absence de mesure reste vide. Aucune interpolation.</p>
  </div>;
}
export default function VideoMeasuredChart({samples=[], durationSeconds, currentSecond,onSeek}: {
  samples?:MeasuredSample[];durationSeconds?:number;currentSecond?:number;onSeek?:(second:number)=>void;
}) {
  const points=(Array.isArray(samples)?samples:[]).filter(s=>s && finite(s.second) && s.second>=0 && finite(s.changePercent) && s.changePercent>=0 && s.changePercent<=100).map(s=>({second:s.second,value:s.changePercent as number}));
  return <div className="space-y-2">
    <p className="text-xs text-white/65">Variation de pixels à 1 Hz (%) — mesure technique, ni attention, ni rétention.</p>
    <AxisPlot points={points} duration={durationSeconds} max={100} unit="%" currentSecond={currentSecond} onSeek={onSeek} empty="Aucune variation visuelle mesurée pour cette source."/>
    <p className="text-xs text-white/50">{points.length} mesures valides. {onSeek?"Cliquer sur un repère pour naviguer dans la vidéo.":"Navigation indisponible tant que le lecteur ne répond pas."}</p>
  </div>;
}
