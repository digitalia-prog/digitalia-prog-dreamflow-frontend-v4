"use client";

import Link from "next/link";
import {useMemo,useState} from "react";
import {useCreativeLibrary} from "@/lib/useCreativeLibrary";
import {readLabReport,type LabEvidence,type LabReport,type LabTest} from "@/lib/creativeLab";
import {safeThumbnailDataUrl,type RecentCreative} from "@/lib/recentCreatives";
import CreativeLabData from "@/components/CreativeLabData";

const fieldClass="block w-full min-w-0 rounded-xl border border-white/15 bg-black/20 px-3 py-3 text-sm text-white";
const actionClass="inline-flex min-h-11 items-center justify-center rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50";
const secondaryClass="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white/80 hover:bg-white/10";
const name=(item:RecentCreative)=>item.advertiserName || "Analyse sauvegardée";
function textOrMissing(value:string){return value || "Non renseigné dans ce rapport.";}
function EvidenceList({items}:{items:LabEvidence[]}){
  return items.length ? <ul className="space-y-2">{items.map((e,i)=><li className="rounded-xl border border-white/10 bg-black/20 p-3" key={i}><p className="text-xs font-semibold text-violet-300">{e.timecode} · {e.source==="audio"?"Audio":e.source==="visual"?"Visuel":e.source}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-white/80">{e.excerpt}</p></li>)}</ul> : <p className="text-sm text-white/60">Aucun extrait horodaté enregistré.</p>;
}
function SelectedCreative({item,letter}:{item:RecentCreative;letter:"A"|"B"}){
  const thumbnail=safeThumbnailDataUrl(item.thumbnailDataUrl || "");
  return <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
    <div className="flex items-start gap-3">
      {thumbnail ? <img src={thumbnail} alt="" className="h-20 w-24 shrink-0 rounded-lg object-cover"/> : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/20 text-2xl font-bold text-violet-300">{letter}</div>}
      <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-violet-300">Création {letter} · {item.platform || "Plateforme non renseignée"}</p><h3 className="mt-1 break-words font-bold">{name(item)}</h3><p className="mt-1 text-xs text-white/60">{item.creativeType || "Contenu analysé"}</p><Link className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-violet-300 underline" href={"/dashboard/library/"+encodeURIComponent(item.id)}>Ouvrir le rapport source</Link></div>
    </div>
  </div>;
}
function Plan({a,b,reportA,reportB}:{a:RecentCreative;b:RecentCreative;reportA:LabReport;reportB:LabReport}){
  const [hypothesis,setHypothesis]=useState(""),[change,setChange]=useState(""),[measure,setMeasure]=useState("");
  const [reference,setReference]=useState(""),[status,setStatus]=useState("");
  function fill(test:LabTest,letter:string){
    setHypothesis(test.hypothesis);setChange(test.change);setMeasure(test.measure);
    setReference(letter+(test.variant?" · "+test.variant:"")+(test.evidence?" · "+test.evidence.timecode+" · "+test.evidence.excerpt:""));setStatus("");
  }
  async function copy(){
    const plan=["Plan de test créatif","A : "+name(a),"B : "+name(b),"Référence : "+(reference||"Plan manuel"),"Hypothèse à vérifier : "+hypothesis,"Modification à tester : "+change,"Indicateur à observer : "+measure,"Les résultats ne sont pas prédits. Vérifier la période, le budget, l’audience et les conditions du test."].join("\n");
    try{await navigator.clipboard.writeText(plan);setStatus("Plan copié. Vous pouvez l’envoyer à votre équipe.");}catch{setStatus("Copie indisponible : sélectionnez et copiez les champs manuellement.");}
  }
  return <section className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
    <h2 className="text-xl font-bold">Préparer un test A/B</h2>
    <p className="text-sm text-white/70">Sélectionnez une hypothèse déjà proposée dans les rapports ou rédigez votre propre test. Ce sont des pistes à vérifier, pas des performances prédites.</p>
    <div className="grid gap-3 md:grid-cols-2">{([{letter:"A",report:reportA},{letter:"B",report:reportB}]).map(({letter,report})=><div key={letter} className="space-y-2"><h3 className="font-semibold">Pistes · {letter}</h3>{report.tests.length?report.tests.map((test,i)=><div key={i} className="rounded-xl border border-white/10 bg-black/20 p-3"><p className="font-semibold text-sm">{test.variant||"Hypothèse à tester"}</p><p className="mt-1 text-sm text-white/70">{textOrMissing(test.hypothesis)}</p>{test.change&&<p className="mt-1 text-sm text-white/70">Modification : {test.change}</p>}{test.measure&&<p className="mt-1 text-xs text-white/65">À observer : {test.measure}</p>}{test.evidence&&<p className="mt-1 text-xs text-violet-300">Repère du rapport : {test.evidence.timecode} · {test.evidence.excerpt}</p>}<button type="button" className={secondaryClass+" mt-2"} onClick={()=>fill(test,letter)}>Utiliser cette piste</button></div>):<p className="text-sm text-white/60">Aucune piste sauvegardée. Rédigez le test ci-dessous.</p>}</div>)}</div>
    <div className="space-y-3 rounded-2xl border border-violet-400/20 p-4">
      {reference&&<p className="text-sm text-violet-300 break-words">Référence du rapport : {reference}</p>}
      <label className="block space-y-1 text-sm"><span>Hypothèse à vérifier</span><textarea rows={2} className={fieldClass} value={hypothesis} onChange={e=>{setHypothesis(e.target.value);setStatus("");}} placeholder="Que souhaitez-vous vérifier ?"/></label>
      <label className="block space-y-1 text-sm"><span>Variable ou modification à tester</span><textarea rows={2} className={fieldClass} value={change} onChange={e=>{setChange(e.target.value);setStatus("");}} placeholder="Ex. modifier uniquement l’ouverture"/></label>
      <label className="block space-y-1 text-sm"><span>Indicateur à observer</span><input className={fieldClass} value={measure} onChange={e=>{setMeasure(e.target.value);setStatus("");}} placeholder="Ex. CTR lien, selon l’objectif"/></label>
      <button className={actionClass} type="button" disabled={!hypothesis.trim()||!change.trim()||!measure.trim()} onClick={()=>void copy()}>Copier le plan de test</button>
      {status&&<p role="status" className="text-sm text-white/75">{status}</p>}
      <p className="text-xs text-white/55">Le brouillon est local à cette page. Copiez-le avant de quitter.</p>
    </div>
  </section>;
}
export default function CreativeLabPage(){
  const {creatives,loading,error,refresh}=useCreativeLibrary();
  const candidates=useMemo(()=>creatives.filter(x=>x.kind==="analysis" && x.result!==null && typeof x.result==="object" && !Array.isArray(x.result)),[creatives]);
  const [idA,setA]=useState(""),[idB,setB]=useState("");
  const a=candidates.find(x=>x.id===idA),b=candidates.find(x=>x.id===idB);
  const aReport=readLabReport(a?.result),bReport=readLabReport(b?.result);
  const fields:{label:string;value:(r:LabReport)=>string}[]=[
    {label:"Hook",value:r=>r.hook},{label:"Angle",value:r=>r.angle},{label:"Structure / synopsis",value:r=>r.structure},
    {label:"Rythme observé",value:r=>r.pacing},{label:"Leviers psychologiques (interprétation)",value:r=>r.psychology.join("\n• ")},
    {label:"CTA",value:r=>r.cta}
  ];
  return <div className="mx-auto max-w-7xl min-w-0 space-y-6">
    <header className="rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.12] to-black/20 p-5 sm:p-7">
      <h1 className="text-3xl font-bold tracking-tight">Creative Lab</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-white/70">Comparez deux analyses créatives de votre bibliothèque, examinez les preuves disponibles et préparez vos prochains tests. Aucun score de performance inventé.</p>
      <div className="mt-4 flex flex-wrap gap-2"><Link className={actionClass} href="/dashboard/analyze-upload">Nouvelle analyse</Link><Link className={secondaryClass} href="/dashboard/library">Bibliothèque</Link><Link className={secondaryClass} href="/dashboard/agency/performance">Performance Ads</Link></div>
    </header>
    <section className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
      <h2 className="text-xl font-bold">Sélectionner deux créations</h2>
      {loading&&<p role="status" className="text-sm text-white/65">Chargement de votre bibliothèque…</p>}
      {error&&<div role="alert" className="space-y-2 text-sm"><p>{error}</p><button className={secondaryClass} onClick={()=>void refresh()}>Réessayer</button></div>}
      {!loading&&!error&&candidates.length<2&&<div className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="font-semibold">{candidates.length===0?"Aucune analyse complète sauvegardée":"Une seule analyse sauvegardée"}</p><p className="mt-1 text-sm text-white/70">Enregistrez au moins deux résultats d’analyse dans votre bibliothèque pour commencer. Les scripts et anciennes fiches sans rapport complet ne sont pas comparés.</p><Link className={actionClass+" mt-3"} href="/dashboard/analyze-upload">Analyser un contenu</Link></div>}
      {candidates.length>=2&&<div className="grid gap-3 md:grid-cols-2">{[{letter:"A",value:idA,set:setA,other:idB},{letter:"B",value:idB,set:setB,other:idA}].map(s=><label key={s.letter} className="space-y-1.5 text-sm font-medium"><span>Création {s.letter}</span><select className={fieldClass} value={s.value} onChange={e=>s.set(e.target.value)}><option value="">Choisir une analyse</option>{candidates.map(x=><option disabled={x.id===s.other} key={x.id} value={x.id}>{name(x)} · {x.platform} · {x.savedAt?new Date(x.savedAt).toLocaleDateString("fr-FR"):""}</option>)}</select></label>)}</div>}
    </section>
    {a&&b&&a.id!==b.id&&<>
      <div className="grid gap-3 md:grid-cols-2"><SelectedCreative item={a} letter="A"/><SelectedCreative item={b} letter="B"/></div>
      <section className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-5 sm:p-6">
        <h2 className="text-xl font-bold">Comparaison créative</h2>
        <p className="text-sm text-white/70">Lecture côte à côte des champs enregistrés, sans nouvelle analyse IA. Les observations et interprétations ne constituent pas une mesure de performance.</p>
        <div className="overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[400px] table-fixed text-left text-sm"><thead><tr className="bg-white/5"><th scope="col" className="w-[28%] p-3">Critère</th><th scope="col" className="p-3">A</th><th scope="col" className="p-3">B</th></tr></thead><tbody>{fields.map(f=><tr key={f.label} className="border-t border-white/10 align-top"><th scope="row" className="p-3 font-semibold text-white/80">{f.label}</th><td className="whitespace-pre-wrap break-words p-3 text-white/70">{textOrMissing(f.value(aReport))}</td><td className="whitespace-pre-wrap break-words p-3 text-white/70">{textOrMissing(f.value(bReport))}</td></tr>)}</tbody></table></div>
        <h3 className="font-bold">Repères horodatés disponibles</h3><div className="grid gap-3 md:grid-cols-2">{[{letter:"A",r:aReport},{letter:"B",r:bReport}].map(x=><div key={x.letter} className="space-y-2"><p className="font-semibold">Création {x.letter}</p><EvidenceList items={x.r.evidence}/>{!!x.r.limitations.length&&<div className="space-y-1 text-xs text-white/65"><strong>Limites enregistrées</strong><ul className="list-disc space-y-1 pl-4">{x.r.limitations.map((v,i)=><li key={i}>{v}</li>)}</ul></div>}</div>)}</div>
      </section>
      <Plan key={"plan:"+a.id+":"+b.id} a={a} b={b} reportA={aReport} reportB={bReport}/>
      <CreativeLabData key={"data:"+a.id+":"+b.id} a={{title:name(a),platform:a.platform||""}} b={{title:name(b),platform:b.platform||""}}/>
    </>}
  </div>;
}
