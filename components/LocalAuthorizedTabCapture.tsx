"use client";

import { useEffect, useRef, useState } from "react";

type Props = { disabled?: boolean; onStart: () => void; onFile: (file: File) => void };
const MAX_BYTES = 90 * 1024 * 1024;
const MAX_MS = 180000;

export default function LocalAuthorizedTabCapture({ disabled, onStart, onFile }: Props) {
  const [local, setLocal] = useState(false);
  const [phase, setPhase] = useState<"idle" | "choosing" | "recording" | "normalizing">("idle");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [downloadFile, setDownloadFile] = useState<File | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(false);
  const discard = useRef(false);

  function release() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }
  function stop(cancel = false) {
    if (cancel) discard.current = true;
    const r = recorderRef.current;
    if (r && r.state !== "inactive") r.stop();
    else release();
  }
  useEffect(() => {
    live.current = true;
    setLocal(["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname));
    return () => { live.current = false; stop(true); release(); };
  }, []);

  async function start() {
    if (disabled || !consent || phase !== "idle") return;
    setPhase("choosing");
    setMessage("");
    setDownloadFile(null);
    discard.current = false;
    try {
      if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === "undefined") throw new Error("Capture indisponible sur ce navigateur.");
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (!live.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      if (stream.getVideoTracks()[0]?.getSettings().displaySurface !== "browser") throw new Error("Sélectionnez un onglet Chrome, pas votre écran ni une fenêtre.");
      if (!stream.getAudioTracks().some((track) => track.readyState === "live" && track.enabled)) throw new Error("Aucune piste audio partagée. Cochez Partager l’audio de l’onglet.");
      const mimeType = ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp9,opus", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("Enregistrement WebM non pris en charge.");
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1800000, audioBitsPerSecond: 128000 });
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      let size = 0;
      let problem = "";
      recorder.ondataavailable = (event) => {
        if (discard.current || !event.data.size) return;
        size += event.data.size;
        if (size > MAX_BYTES) { problem = "Capture trop volumineuse. Recommencez sur un passage plus court."; stop(true); return; }
        chunks.push(event.data);
      };
      recorder.onerror = () => { problem = "Erreur pendant l’enregistrement."; stop(true); };
      recorder.onstop = async () => {
        release(); recorderRef.current = null;
        if (!live.current) return;
        if (discard.current || !size) { setPhase("idle"); setMessage(problem || "Capture annulée ou vide."); return; }
        const recorded = new File(chunks, `instagram-capture-onglet-${Date.now()}.webm`, { type: "video/webm" });
        setDownloadFile(recorded);
        setPhase("normalizing");
        setMessage("Préparation locale du WebM : durée, synchronisation et contrôle du signal audio. Aucun envoi au moteur IA.");
        try {
          const response = await fetch("/api/local-capture-normalize", {
            method: "POST", headers: { "Content-Type": "video/webm" }, body: recorded,
            signal: AbortSignal.timeout(135000),
          });
          if (!response.ok) {
            const data = await response.json().catch(() => null);
            throw new Error(data?.error || `Normalisation HTTP ${response.status}`);
          }
          const duration = Number(response.headers.get("X-UGC-Duration"));
          const peakHeader = response.headers.get("X-UGC-Audio-Peak");
          const peak = Number(peakHeader);
          if (peakHeader === null || !Number.isFinite(peak) || peak <= -70) throw new Error("Signal audio non validé. Recommencez la capture.");
          const normalized = await response.blob();
          if (!Number.isFinite(duration) || duration <= 0 || !normalized.size || normalized.size > MAX_BYTES) throw new Error("Durée ou fichier normalisé invalide.");
          if (!live.current || discard.current) return;
          const prepared = new File([normalized], recorded.name.replace(/\.webm$/, "-normalisee.webm"), { type: "video/webm" });
          setDownloadFile(prepared);
          onFile(prepared);
          setMessage(`Capture normalisée : ${duration.toFixed(2)} s. Signal audio détecté. Vérifiez le lecteur avant de lancer l’analyse. Aucun envoi automatique.`);
        } catch (error) {
          if (live.current && !discard.current) setMessage(`${error instanceof Error ? error.message : "Normalisation impossible."} La capture brute reste téléchargeable ; analyse non préparée.`);
        } finally {
          if (live.current) setPhase("idle");
        }
      };
      stream.getVideoTracks()[0].addEventListener("ended", () => stop(), { once: true });
      stream.getAudioTracks().forEach((track) => track.addEventListener("ended", () => { problem = "Piste audio interrompue ; capture annulée."; stop(true); }, { once: true }));
      onStart();
      recorder.start(1000);
      timer.current = setTimeout(() => stop(), MAX_MS);
      setPhase("recording");
      setMessage("Enregistrement en cours. Jouez uniquement la vidéo autorisée, puis arrêtez la capture.");
    } catch (error) {
      release(); recorderRef.current = null;
      if (live.current) { setPhase("idle"); setMessage(error instanceof Error ? error.message : "Capture impossible."); }
    }
  }
  if (!local) return null;
  return (
    <div className="mt-4 rounded-2xl border border-violet-400/25 bg-violet-500/5 p-4 text-sm text-white/75">
      <p className="font-semibold text-violet-200">Instagram · Capture autorisée (test local)</p>
      <p className="mt-2 text-xs leading-5">Enregistre uniquement le contenu que vous avez le droit d’utiliser. Ouvrez la vidéo seule dans un onglet Chrome, sans notifications ni autres sons. La capture n’est pas le fichier original et peut inclure l’interface. Maximum 3 minutes.</p>
      <label className="mt-3 flex items-start gap-2 text-xs"><input type="checkbox" checked={consent} disabled={phase !== "idle"} onChange={(e) => setConsent(e.target.checked)} /> Je suis autorisé à enregistrer et analyser ce contenu.</label>
      <div className="mt-3 flex flex-wrap gap-2">
        {phase === "recording" ? <><button type="button" className="rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white" onClick={() => stop()}>Arrêter et préparer le fichier</button><button type="button" className="rounded-lg border border-white/20 px-4 py-2" onClick={() => stop(true)}>Annuler</button></> : <button type="button" disabled={disabled || !consent || phase !== "idle"} onClick={start} className="rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white disabled:opacity-40">{phase === "normalizing" ? "Normalisation locale…" : phase === "choosing" ? "Sélection de l’onglet…" : "Enregistrer un onglet avec le son"}</button>}
      </div>
      {downloadFile && phase === "idle" && (
        <button type="button" className="mt-3 rounded-lg border border-violet-400/40 px-4 py-2 font-semibold text-violet-200" onClick={() => {
          const url = URL.createObjectURL(downloadFile);
          const link = document.createElement("a");
          link.href = url;
          link.download = downloadFile.name;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 30000);
        }}>Télécharger la capture WebM</button>
      )}
      {message && <p role="status" className="mt-3 text-xs leading-5">{message}</p>}
    </div>
  );
}
