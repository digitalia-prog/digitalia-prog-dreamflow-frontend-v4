"use client";
import {useRef,useState} from "react";
import {mediaAllowed, MediaConsentNotice, useMediaConsent} from "@/components/ConsentProvider";
import {agency,delta} from "./agencyMetrics";


function Hook({src}:{src:string}){
 const {externalMedia}=useMediaConsent();
 const allowed=mediaAllowed(src,externalMedia);
 const ref=useRef<HTMLVideoElement>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [frames,setFrames]=useState<{at:number;src:string;candidate:boolean}[]>([]);

 async function inspect(){
   const v=ref.current;
   if(!v||busy||!allowed)return;
   setBusy(true);setError("");setFrames([]);
   const wait=(name:string)=>new Promise<void>((ok,fail)=>{
     const done=()=>{clearTimeout(timer);v.removeEventListener(name,ready);v.removeEventListener("error",failed)};
     const ready=()=>{done();ok()};
     const failed=()=>{done();fail(new Error("Décodage indisponible"))};
     const timer=setTimeout(failed,4500);
     v.addEventListener(name,ready);v.addEventListener("error",failed);
   });
   try{
     if(v.readyState<2){const p=wait("loadeddata");v.src=src;await p}
     if(!v.videoWidth||!v.videoHeight)throw Error();
     const canvas=document.createElement("canvas");
     const scale=240/Math.max(v.videoWidth,v.videoHeight);
     canvas.width=Math.max(1,Math.round(v.videoWidth*scale));
     canvas.height=Math.max(1,Math.round(v.videoHeight*scale));
     const ctx=canvas.getContext("2d",{willReadFrequently:true});
     if(!ctx)throw Error();
     let prev:Uint8ClampedArray|undefined;
     const list:typeof frames=[];
     for(let i=0;i<15&&i/5<v.duration;i++){
       if(ref.current!==v)return;
       if(v.currentTime!==i/5){const p=wait("seeked");v.currentTime=i/5;await p}
       ctx.drawImage(v,0,0,canvas.width,canvas.height);
       const pix=ctx.getImageData(0,0,canvas.width,canvas.height).data;
       list.push({at:v.currentTime,src:canvas.toDataURL("image/jpeg",.85),candidate:!!prev&&delta(prev,pix)>.22});
       prev=pix;
     }
     if(!list.length)throw Error();
     setFrames(list);
   }catch{setError("Lecture locale impossible. Aucun changement de plan déduit.")}
   finally{setBusy(false)}
 }
 if(!allowed)return <MediaConsentNotice/>;
 return <div className="mt-4"><video hidden muted playsInline ref={ref} preload="none"/>
 <button type="button" disabled={busy} onClick={inspect} className="rounded-xl border border-cyan-300/40 px-4 py-2 text-cyan-200">{busy?"Lecture locale…":"Examiner les 3 premières secondes"}</button>
 <div role="status">{error}{frames.length>0&&<p>{frames.length} images locales à 5 Hz · {frames.filter(x=>x.candidate).length} ruptures possibles. Une différence moyenne des couleurs supérieure à 22 % peut aussi venir d’un mouvement ou d’un flash. Vérifier les textes sur plusieurs images.</p>}</div>
 <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{frames.map((x,i)=><figure key={i} className={x.candidate?"ring-2 ring-amber-300":""}><img alt={"Image à "+x.at.toFixed(1)+" seconde"} src={x.src} className="w-full"/><figcaption>{x.at.toFixed(1)} s {x.candidate?"· à vérifier":""}</figcaption></figure>)}</div></div>
}

export default function AgencyBrief({b,src,channel}:{channel:string;b:ReturnType<typeof agency>;src?:string}){

 function exportBrief(){
   const w=window.open("","_blank","width=880,height=800");
   if(!w){window.alert("Autorise les fenêtres contextuelles pour imprimer la synthèse.");return}
   w.opener=null;
   const d=w.document;d.title="UGC Growth · Décision agence";
   d.body.style.cssText="font:12pt/1.45 system-ui;color:#192034;max-width:780px;margin:32px";
   function add(tag:string,text:string){const el=d.createElement(tag);el.textContent=text;d.body.appendChild(el)}
   add("h1","UGC Growth · "+channel);add("h2",b.verdict);
   for(const [title,items] of [["Constats et tests",b.insights.map((fact,i)=>fact+(b.tests[i]?" Test proposé · "+b.tests[i]:""))],["Appel au public",[b.ctaLine]],["Variation visuelle",[b.rhythm]],["Points de vigilance",b.notes],["Déclarations à justifier",b.claims]] as const){
     if(!items.length)continue;
     add("h3",title);items.forEach((s,i)=>add("p",(i+1)+". "+s));
   }
   add("p","Détection indicative, principalement en français. Déclarations non vérifiées. Variations de pixels et résultats de campagne sont distincts. Aucune performance prédite.");
   w.focus();w.print();
 }
 function group(title:string,items:string[]){return items.length?<div className="mt-5"><h3 className="font-bold text-cyan-200">{title}</h3><ol className="mt-2 list-decimal space-y-2 pl-5">{items.map((s,i)=><li key={i}>{s}</li>)}</ol></div>:null}
 return <article className="rounded-3xl border border-cyan-300/20 bg-[#111526] p-5 text-sm leading-6 text-white/85 md:p-7">
 <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">Décision agence · {channel} · 1.9.1k</p>
 <h2 className="mt-3 text-xl font-semibold text-white">{b.verdict}</h2>
 {b.insights.map((fact,i)=><section key={i} className="mt-4 rounded-xl border border-white/10 p-4"><h3 className="font-semibold text-cyan-200">Constat {i+1}</h3><p>{fact}</p>{b.tests[i]&&<p className="mt-3"><strong>Test proposé · </strong>{b.tests[i]}</p>}</section>)}
 <p className="mt-4">{b.ctaLine}</p><p className="mt-4">{b.rhythm}</p>{group("Points de vigilance",b.notes)}
 <p className="mt-2 text-xs text-white/70">Un texte incomplet sur une seule image peut correspondre à une animation. Vérifier les images voisines.</p>
 
 {b.tests.some(Boolean)&&<p className="mt-2 text-xs text-white/70">Comparer les versions dans les mêmes conditions. Les variations visuelles ne mesurent pas la rétention.</p>}
 <details className="mt-4"><summary className="cursor-pointer font-semibold text-amber-200">Déclarations à justifier · {b.claims.length} extrait(s)</summary>
 {b.claims.length?group("Éléments déclarés, non vérifiés",b.claims):<p>Aucun signal repéré par les règles en français. Cela ne valide pas les affirmations de la vidéo.</p>}</details>
 <button type="button" className="mt-4 block font-semibold text-cyan-200 underline" onClick={exportBrief}>Imprimer la synthèse / PDF</button>
 {src?.startsWith("blob:")&&<Hook key={src} src={src}/>}
 </article>
}
