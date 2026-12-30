"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {saveRecentCreative,libraryError,safeThumbnailDataUrl,type RecentCreative} from "@/lib/recentCreatives";
type Input = Omit<RecentCreative,"id"|"savedAt">;

// Extraire une image du fichier déjà sélectionné et analysé, sans envoyer ni
// conserver la vidéo entière. L'échec ou le délai ne bloque pas la sauvegarde.
function videoThumbnail(file: File): Promise<string> {
  return new Promise(resolve => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    let completed = false;
    let sought = false;
    function finish(value = "") {
      if (completed) return;
      completed = true;
      window.clearTimeout(timer);
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      try { video.removeAttribute("src"); video.load(); } catch { /* cleanup best effort */ }
      URL.revokeObjectURL(url);
      resolve(value);
    }
    function sample() {
      if (video.readyState < 2 || !video.videoWidth || !video.videoHeight || video.seeking) { finish(); return; }
      try {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 352 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) { finish(); return; }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.72, 0.55, 0.4]) {
          const image = canvas.toDataURL("image/jpeg", quality);
          if (image.startsWith("data:image/jpeg;base64,") && image.length <= 48000) { finish(image); return; }
        }
        finish();
      } catch { finish(); }
    }
    const timer = window.setTimeout(sample, 4000);
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onerror = () => finish();
    video.onloadeddata = () => {
      if (completed || sought) return;
      sought = true;
      if (Number.isFinite(video.duration) && video.duration > 1) {
        try { video.currentTime = Math.min(0.7, video.duration / 3); }
        catch { sample(); }
      } else sample();
    };
    video.onseeked = sample;
    try { video.src = url; video.load(); } catch { finish(); }
  });
}

export default function SaveCreative({creative,previewFile}: {creative:Input;previewFile?:File|null}) {
  const [status,setStatus] = useState("saving");
  const [error,setError] = useState("");
  const job = useRef<{input:Input;previewFile?:File|null;id:string;owner:string;running:boolean}|null>(null);
  const latest = useRef({creative,previewFile}); latest.current = {creative,previewFile};
  async function save() {
    const task = job.current; if (!task || task.running) return;
    task.running = true; setStatus("saving"); setError("");
    try {
      if (!task.owner) {const {data,error} = await createClient().auth.getUser(); if(error || !data.user) throw error || new Error("Session absente"); task.owner=data.user.id;}
      if (task.previewFile && !safeThumbnailDataUrl(task.input.thumbnailDataUrl)) {
        const image = await videoThumbnail(task.previewFile).catch(() => "");
        task.previewFile = null;
        if (image) task.input = {...task.input,thumbnailDataUrl:image};
      }
      await saveRecentCreative(task.input,task.id,task.owner);
      if (job.current === task) setStatus("saved");
    } catch(e) {if(job.current === task) {setStatus("error");setError(libraryError(e));}}
    finally {task.running=false;}
  }
  useEffect(() => {
    // Une seule écriture par résultat, y compris sous React StrictMode.
    if (!job.current || job.current.input.result !== latest.current.creative.result) {
      job.current={input:latest.current.creative,previewFile:latest.current.previewFile,id:(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`),owner:"",running:false};
      void save();
    }
  },[creative.result]);
  return <div role="status" className="my-4 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-4 text-sm text-white/80">
    {status === "saving" ? "Enregistrement dans votre bibliothèque…" : status === "saved" ? <><span>Enregistré dans votre bibliothèque. </span><Link className="underline text-violet-200" href={`/dashboard/library/${job.current?.id}`}>Ouvrir</Link></> : <><span>{error} </span><button type="button" className="underline text-violet-200" onClick={() => void save()}>Réessayer l’enregistrement</button></>}
  </div>;
}
