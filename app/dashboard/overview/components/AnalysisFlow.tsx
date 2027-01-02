"use client";
import {useEffect,useRef,type ReactNode} from "react";
import Link from "next/link";
import {designHref} from "@/lib/designReviewLinks";
type AnalysisFlowProps = {open:boolean;onClose:()=>void;previewOnly?:boolean};
function AdIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path
        d="M4 13V8.5C4 7.11929 5.11929 6 6.5 6H9L16 3V18L9 15H6.5C5.11929 15 4 13.8807 4 12.5V13Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M9 15L10.5 21H7.5L6 15"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M19 7C20.3333 8.33333 20.3333 12.6667 19 14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <rect
        x="3"
        y="5"
        width="13"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M16 10L21 7V17L16 14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AudioIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <rect
        x="9"
        y="3"
        width="6"
        height="12"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M5 11V12C5 15.866 8.13401 19 12 19C15.866 19 19 15.866 19 12V11"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12 19V22M9 22H15"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path
        d="M12 16V4M7 9L12 4L17 9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 14V18C5 19.1046 5.89543 20 7 20H17C18.1046 20 19 19.1046 19 18V14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path
        d="M10 14L14 10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M7.5 16.5L5.5 18.5C3.567 20.433 3.567 23.567 5.5 25.5"
        transform="translate(0 -7)"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M16.5 7.5L18.5 5.5C20.433 3.567 23.567 3.567 25.5 5.5"
        transform="translate(-7 0)"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}


const options: Array<{title:string;description:string;href:string;icon:ReactNode;formats:string}> = [
  {title:"Fichier vidéo",description:"Importez une vidéo publicitaire ou organique dont vous disposez.",href:"/dashboard/analyze-upload?mode=video_file",icon:<VideoIcon/>,formats:"MP4 · MOV · WEBM"},
  {title:"Lien vidéo",description:"Collez un lien compatible. Si le média est inaccessible, importez le fichier original.",href:"/dashboard/analyze-upload?mode=video_url",icon:<LinkIcon/>,formats:"TikTok · YouTube · Shorts"},
  {title:"Fichier audio",description:"Importez un audio pour analyser ses paroles et son contenu.",href:"/dashboard/analyze-upload?mode=audio_file",icon:<AudioIcon/>,formats:"MP3 · WAV · M4A"},
  {title:"Extension Chrome",description:"Capturez ou importez une création depuis une plateforme prise en charge.",href:"/dashboard/extensions",icon:<AdIcon/>,formats:"Meta · TikTok · YouTube · Instagram"},
];
export default function AnalysisFlow({open,onClose,previewOnly=false}:AnalysisFlowProps){
 const dialog=useRef<HTMLDialogElement>(null);
 const closeButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const d=dialog.current;if(!d)return;if(open&&!d.open){d.showModal();closeButton.current?.focus();}else if(!open&&d.open)d.close();},[open]);
 function close(){dialog.current?.close();onClose();}
 return <dialog ref={dialog} onCancel={e=>{e.preventDefault();close();}} onClose={onClose} aria-labelledby="analysis-flow-title" aria-describedby="analysis-flow-description" className="ugc-dialog fixed inset-0 m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-3xl overflow-y-auto rounded-3xl border border-white/10 bg-[#151522] p-0 text-white shadow-2xl">
  <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/10 bg-[#151522] px-5 py-5 sm:px-7">
   <div><h2 id="analysis-flow-title" className="text-xl font-semibold text-white md:text-2xl">Nouvelle analyse</h2><p id="analysis-flow-description" className="mt-2 text-sm leading-6 text-white/65">Choisissez la source de votre contenu.</p></div>
   <button ref={closeButton} type="button" onClick={close} aria-label="Fermer la fenêtre" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 text-2xl text-white/70">×</button>
  </header>
  <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6">
   {options.map(item=><Link key={item.href} href={designHref(item.href,previewOnly)} onClick={close} className="group flex min-h-40 flex-col rounded-2xl border border-white/10 bg-white/[0.025] p-5 transition hover:border-violet-400/40 hover:bg-violet-500/10">
    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">{item.icon}</span>
    <span className="mt-3 font-semibold text-white">{item.title}</span><span className="mt-1 text-sm leading-6 text-white/65">{item.description}</span>
    <span className="mt-auto pt-3 text-xs font-medium text-violet-300">{item.formats} <span aria-hidden="true">→</span></span>
   </Link>)}
  </div>
 </dialog>;
}
