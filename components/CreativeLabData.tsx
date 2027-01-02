"use client";

import {useMemo,useState,useRef} from "react";
import {groupRows,parseDelimited,rowsFromMapping,suggestColumns,type AdRow,type ColumnMap,type Key,type AdMetrics} from "@/lib/adniaAdsData";
import {labRegie} from "@/lib/creativeLab";

type Creative = {title:string; platform:string};
const columns: {key:Key; label:string; required?:boolean}[] = [
  {key:"campaign",label:"Campagne"}, {key:"ad",label:"Nom de publicité"}, {key:"adId",label:"Identifiant publicité"},
  {key:"spend",label:"Dépenses",required:true}, {key:"impressions",label:"Impressions",required:true}, {key:"clicks",label:"Clics",required:true},
  {key:"conversions",label:"Conversions"}, {key:"revenue",label:"Valeur attribuée"}
];
const inputClass = "block w-full min-w-0 rounded-xl border border-white/15 bg-black/20 px-3 py-2.5 text-sm text-white";
const buttonClass = "rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50";
const number = (n:number|null,digits=0) => n===null ? "N/D" : new Intl.NumberFormat("fr-FR",{maximumFractionDigits:digits}).format(n);
export default function CreativeLabData({a,b}:{a:Creative;b:Creative}) {
  const [fileName,setFileName]=useState("");
  const [source,setSource]=useState<{headers:string[];rows:Record<string,string>[]} | null>(null);
  const [mapping,setMapping]=useState<ColumnMap>({} as ColumnMap);
  const [rows,setRows]=useState<AdRow[]>([]);
  const [rejected,setRejected]=useState(0);
  const [platform,setPlatform]=useState("");
  const [currency,setCurrency]=useState("EUR");
  const [period,setPeriod]=useState("");
  const [clickType,setClickType]=useState("Clics sur lien / destination");
  const [idA,setIdA]=useState("");const [idB,setIdB]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const [error,setError]=useState("");const [reading,setReading]=useState(false);
  const uploadSequence=useRef(0);
  const groups=useMemo(()=>groupRows(rows),[rows]);
  const selectedA=groups.find(g=>g.id===idA), selectedB=groups.find(g=>g.id===idB);
  const mismatch=!!platform && [labRegie(a.platform),labRegie(b.platform)].some(x=>x && x!==platform);
  const canConfirm=!!selectedA && !!selectedB && idA!==idB && !!platform && !!period.trim() && !mismatch;
  const valid=confirmed && canConfirm;
  function resetPair(){setIdA("");setIdB("");setConfirmed(false);}
  async function upload(file?:File) {
    const seq=++uploadSequence.current;
    setError("");setSource(null);setRows([]);setRejected(0);setFileName("");setReading(false);resetPair();
    if(!file)return;
    if(file.size>10_000_000){setError("Le fichier dépasse 10 Mo.");return;}
    setReading(true);
    try {const result=parseDelimited(await file.text());if(seq!==uploadSequence.current)return;setSource(result);setMapping(suggestColumns(result.headers));setFileName(file.name);}
    catch(e){if(seq===uploadSequence.current)setError(e instanceof Error?e.message:"Fichier illisible.");}
    finally{if(seq===uploadSequence.current)setReading(false);}
  }
  function calculate(){
    if(!source)return;
    setError("");setRows([]);resetPair();setRejected(0);
    try{
      if(!mapping.ad && !mapping.adId)throw new Error("Associez un nom ou un identifiant de publicité.");
      const required=[mapping.spend,mapping.impressions,mapping.clicks].filter(Boolean);
      if(new Set(required).size!==required.length)throw new Error("Les trois métriques obligatoires doivent utiliser des colonnes distinctes.");
      const parsed=rowsFromMapping(source.rows,mapping);
      if(!parsed.rows.length)throw new Error("Aucune ligne valide.");
      if(parsed.rows.some(row=>!row.ad && !row.adId))throw new Error("Certaines lignes valides n’ont ni nom ni identifiant de publicité.");
      const grouped=groupRows(parsed.rows);
      if(grouped.length<2)throw new Error("Deux publicités distinctes au minimum sont nécessaires.");
      setRows(parsed.rows);setRejected(parsed.rejected);
    }catch(e){setError(e instanceof Error?e.message:"Calcul impossible.");}
  }
  const money=(n:number|null)=>n===null?"N/D":new Intl.NumberFormat("fr-FR",{style:"currency",currency}).format(n);
  const metricsRows:{label:string;value:(m:AdMetrics)=>string}[]=[
    {label:"Dépenses",value:m=>money(m.spend)},{label:"Impressions",value:m=>number(m.impressions)},
    {label:clickType,value:m=>number(m.clicks)},{label:"CTR",value:m=>m.ctr===null?"N/D":number(m.ctr,2)+" %"},
    {label:"CPC",value:m=>money(m.cpc)},{label:"CPM",value:m=>money(m.cpm)},
    {label:"Conversions",value:m=>number(m.conversions,2)},{label:"CPA",value:m=>money(m.cpa)},
    {label:"Valeur attribuée",value:m=>money(m.revenue)},{label:"ROAS",value:m=>m.roas===null?"N/D":number(m.roas,2)+" ×"}
  ];
  return <section className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
    <h2 className="text-xl font-bold">Comparer les résultats mesurés</h2>
    <p className="text-sm leading-6 text-white/70">Importez un même export CSV/TSV pour associer les deux publicités à leurs analyses. Les chiffres sont calculés dans ce navigateur, sans IA et sans envoi du fichier au serveur.</p>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-1 text-sm"><span>Régie de l’export</span><select className={inputClass} value={platform} onChange={e=>{setPlatform(e.target.value);setConfirmed(false);}}><option value="">Choisir</option><option>Meta Ads</option><option>TikTok Ads</option><option>Google Ads</option><option>Autre export</option></select></label>
      <label className="space-y-1 text-sm"><span>Devise</span><select className={inputClass} value={currency} onChange={e=>{setCurrency(e.target.value);setConfirmed(false);}}>{["EUR","USD","GBP","CAD"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label className="space-y-1 text-sm"><span>Période de l’export *</span><input className={inputClass} value={period} maxLength={100} onChange={e=>{setPeriod(e.target.value);setConfirmed(false);}} placeholder="Ex. 1–7 janvier"/></label>
      <label className="space-y-1 text-sm"><span>Nature des clics</span><select className={inputClass} value={clickType} onChange={e=>{setClickType(e.target.value);setConfirmed(false);}}><option>Clics sur lien / destination</option><option>Tous les clics</option></select></label>
    </div>
    {mismatch && <p role="alert" className="rounded-xl border border-amber-400/30 p-3 text-sm text-amber-200">La régie déclarée ne correspond pas à la plateforme connue d’au moins une analyse. La comparaison chiffrée est bloquée : utilisez deux créas de la même régie ou l’espace Performance Ads pour examiner les exports séparément.</p>}
    <label className="block rounded-xl border border-dashed border-violet-400/30 bg-black/20 p-4 text-sm"><span className="mb-2 block font-semibold">Importer CSV / TSV (10 Mo maximum)</span><input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" className="block w-full text-sm" onChange={e=>void upload(e.target.files?.[0])}/></label>
    {reading && <p role="status" className="text-sm">Lecture du fichier…</p>}
    {source && <div className="space-y-3"><p className="text-sm text-white/65">{fileName} · {source.rows.length} lignes</p><h3 className="font-semibold">Associer les colonnes</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{columns.map(c=><label key={c.key} className="space-y-1 text-sm"><span>{c.label}{c.required?" *":""}</span><select className={inputClass} value={mapping[c.key]||""} onChange={e=>{setMapping(m=>({...m,[c.key]:e.target.value}));setRows([]);resetPair();}}><option value="">Non disponible</option>{source.headers.map(h=><option key={h} value={h}>{h}</option>)}</select></label>)}</div><button type="button" className={buttonClass} onClick={calculate}>Calculer depuis l’export</button></div>}
    {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    {!!groups.length && <div className="space-y-3 rounded-2xl border border-white/10 p-4">
      <p className="text-sm text-white/65">{rows.length} lignes exploitées · {rejected} rejetées · {groups.length} publicités regroupées</p>
      <div className="grid gap-3 md:grid-cols-2">{([{name:"A",title:a.title,id:idA,set:setIdA,other:idB},{name:"B",title:b.title,id:idB,set:setIdB,other:idA}]).map(x=><label key={x.name} className="space-y-1 text-sm"><span>Associer {x.name} · {x.title}</span><select className={inputClass} value={x.id} onChange={e=>{x.set(e.target.value);setConfirmed(false);}}><option value="">Sélectionner la publicité</option>{groups.map(g=><option key={g.id} value={g.id} disabled={g.id===x.other}>{g.ad} · {g.campaign}{g.adId?" · "+g.adId:""}</option>)}</select></label>)}</div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" disabled={!canConfirm} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>Je confirme que ces publicités correspondent aux deux créas et que la période, la devise et la définition des métriques sont comparables.</span></label>
      {!canConfirm && <p className="text-xs text-white/60">Sélectionnez deux publicités différentes, la régie et la période avant confirmation.</p>}
    </div>}
    {valid && selectedA && selectedB && <div className="space-y-3">
      <h3 className="font-bold">Résultats A / B</h3><p className="text-xs text-white/65">Source : {platform} · {fileName} · {period} · {currency}. Export déclaré, non vérifié par API. N/D = donnée absente ou calcul impossible.</p>
      <div className="overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[400px] text-left text-sm"><thead><tr className="bg-white/5"><th scope="col" className="p-3">Indicateur</th><th scope="col" className="p-3">A · {selectedA.ad}</th><th scope="col" className="p-3">B · {selectedB.ad}</th></tr></thead><tbody>{metricsRows.map(m=><tr key={m.label} className="border-t border-white/10"><th scope="row" className="p-3 font-medium text-white/70">{m.label}</th><td className="p-3 font-semibold">{m.value(selectedA.metrics)}</td><td className="p-3 font-semibold">{m.value(selectedB.metrics)}</td></tr>)}</tbody></table></div>
      <p className="text-xs text-white/65">Une différence de résultats ne prouve pas l’effet du hook : budget, audience, placement, attribution et durée peuvent différer. Les associations et le CSV restent en mémoire uniquement jusqu’au départ de cette page.</p>
    </div>}
  </section>;
}
