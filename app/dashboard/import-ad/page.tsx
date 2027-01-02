"use client";
import { mediaAllowed, MediaConsentNotice, useMediaConsent } from "@/components/ConsentProvider";
import { checkInstagram } from "./agencyMetrics";

import { readPreferredLocale, REPORT_LANGUAGES, savePreferredLocale, type ReportLocale } from "@/lib/ugcReportLocale";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { cleanInstagramCapture } from "@/lib/ugcInstagramCapture";
import AnalysisResults, { type AnalysisResult } from "./AnalysisResults";
import SaveCreative from "@/components/SaveCreative";
import LocalAuthorizedTabCapture from "@/components/LocalAuthorizedTabCapture";
import { sanitizeVisualReport } from "@/lib/ugcVisualGuard";
import { safeThumbnailDataUrl } from "@/lib/libraryThumbnail";
import PrintCreativeReport from "@/components/PrintCreativeReport";
import VideoIntelligenceCoverage from "@/components/VideoIntelligenceCoverage";
import AdPerformanceForVideo from "@/components/AdPerformanceForVideo";
import { extractDescriptionEvidence } from "@/lib/creativeSourceEvidence";

type CapturedAd = {
  sourcePlatform?: string;
  platform?: string;
  source?: string;
  sourceUrl?: string;
  libraryId?: string;
  advertiserName?: string;
  adText?: string;
  callToAction?: string;
  landingPage?: string;
  publishedAt?: string;
  creativeUrl?: string;
  posterUrl?: string;
  videoId?: string;
  title?: string;
  creativeType?: "video" | "image" | "unknown" | string;
  excerpt?: boolean;
  capturedAt?: string;
};

type AnalysisStatus =
  | "preparing"
  | "ready"
  | "analyzing"
  | "success"
  | "error";

function decodeUtf8Base64(value: string): string {
  const normalized = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/\s/g, "+");

  const binary = window.atob(normalized);

  const bytes = Uint8Array.from(binary, (character) =>
    character.charCodeAt(0)
  );

  return new TextDecoder().decode(bytes);
}

function decodePayload(payload: string | null): CapturedAd | null {
  if (!payload || typeof window === "undefined") {
    return null;
  }

  const attempts = [
    payload,
    (() => {
      try {
        return decodeURIComponent(payload);
      } catch {
        return payload;
      }
    })()
  ];

  for (const candidate of attempts) {
    try {
      const json = decodeUtf8Base64(candidate);
      const parsed = JSON.parse(json);

      if (parsed && typeof parsed === "object") {
        return parsed as CapturedAd;
      }
    } catch {
      // Essai suivant.
    }

    try {
      const parsed = JSON.parse(candidate);

      if (parsed && typeof parsed === "object") {
        return parsed as CapturedAd;
      }
    } catch {
      // Essai suivant.
    }
  }

  return null;
}

function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(url);
}

function isBlobUrl(url: string): boolean {
  return url.startsWith("blob:");
}

function inferPlatformFromUrl(url: string): string {
  const value = url.toLowerCase();

  if (value.includes("tiktok.com")) return "tiktok";
  if (value.includes("youtube.com") || value.includes("youtu.be")) return "youtube";
  if (value.includes("instagram.com")) return "instagram";
  if (value.includes("facebook.com") || value.includes("fb.watch")) return "meta";

  return "web";
}

export default function ImportAdPage() {
  const { externalMedia } = useMediaConsent();
  const searchParams = useSearchParams();

  const payload = searchParams.get("payload");
  const shareUrl = searchParams.get("shareUrl");
  const platformFromUrl = searchParams.get("platform");
  const sourceFromUrl = searchParams.get("source");
  const directCaptureParam = searchParams.get("directCapture") || "";
  const directCaptureToken = /^[a-f0-9-]{36}$/i.test(directCaptureParam) ? directCaptureParam : "";
  const directCaptureStarted = useRef(false);

  const ad = useMemo<CapturedAd | null>(() => {
    const decoded = decodePayload(payload);
    if (decoded) {
      return cleanInstagramCapture(decoded);
    }

    const sharedUrl = shareUrl?.trim();
    if (!sharedUrl) {
      return null;
    }

    const detectedPlatform = inferPlatformFromUrl(sharedUrl);

    return {
      sourcePlatform: detectedPlatform,
      platform: detectedPlatform,
      source: "ios-share",
      sourceUrl: sharedUrl,
      creativeType: "unknown",
      capturedAt: new Date().toISOString(),
    } satisfies CapturedAd;
  }, [payload, shareUrl]);

const [mounted, setMounted] = useState(false);

useEffect(() => {
setMounted(true);
}, []);

  const hasStartedAutomatically = useRef(false);

  const [status, setStatus] = useState<AnalysisStatus>("preparing");
  const [message, setMessage] = useState("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [libraryThumbnail, setLibraryThumbnail] = useState("");
  const [forceVideo, setForceVideo] = useState(false);
  // UGC_LOCAL_INSTAGRAM_IMPORT_V190 — preserve local tests and gated direct capture.
  const [localMedia, setLocalMedia] = useState<{file: File; capture: boolean} | null>(null);
  const [localPreview, setLocalPreview] = useState("");
  const [directRawFile, setDirectRawFile] = useState<File | null>(null);
  const [directRawUrl, setDirectRawUrl] = useState("");
  useEffect(() => {
    if (!directRawFile) { setDirectRawUrl(""); return; }
    const objectUrl = URL.createObjectURL(directRawFile);
    setDirectRawUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [directRawFile]);
  useEffect(() => {
    if (!localMedia) { setLocalPreview(""); return; }
    const objectUrl = URL.createObjectURL(localMedia.file);
    setLocalPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [localMedia]);
  const [extensionPlayerReady, setExtensionPlayerReady] = useState(false);
  const [reportLocale,setReportLocale]=useState<ReportLocale>("en-US");
  useEffect(()=>{setReportLocale(readPreferredLocale());},[]);
  const [recoveredPlaybackUrl,setRecoveredPlaybackUrl]=useState("");
  const [verifiedPost,setVerifiedPost]=useState<{advertiserName?:string;adText?:string}|null>(null);


  const rawPlatform =
    ad?.sourcePlatform ||
    ad?.platform ||
    platformFromUrl ||
    "unknown";

  const platform =
    ["youtube_shorts", "youtube-short", "youtubeshorts"].includes(
      rawPlatform.toLowerCase()
    )
      ? "youtube"
      : rawPlatform.toLowerCase() === "facebook"
        ? "meta"
        : rawPlatform.toLowerCase();

  const creativeUrl = ad?.creativeUrl?.trim() || "";
  const posterUrl = ad?.posterUrl?.trim() || "";
  const sourceUrl = ad?.sourceUrl?.trim() || "";

  const youtubeVideoId = (() => {
    if (platform !== "youtube") return undefined;
    try {
      const u = new URL(sourceUrl);
      const id = u.hostname === "youtu.be"
        ? u.pathname.split("/")[1]
        : u.searchParams.get("v") ||
          u.pathname.match(/\/(?:shorts|embed)\/([^/]+)/)?.[1];

      return id && /^[A-Za-z0-9_-]{11}$/.test(id)
        ? id : undefined;
    } catch {
      return undefined;
    }
  })();



  const platformLabel =
    platform === "tiktok"
      ? "TikTok"
      : platform === "youtube"
        ? "YouTube"
        : platform === "instagram"
          ? "Instagram"
          : platform === "meta"
            ? "Meta"
            : platform
              ? platform.charAt(0).toUpperCase() + platform.slice(1)
              : "publicitaire";
  const analysisUrl = /^https?:\/\//i.test(creativeUrl) && !(ad?.creativeType === "video" && isImageUrl(creativeUrl)) ? creativeUrl : sourceUrl;
  const resolvedAuthor=verifiedPost?.advertiserName || ad?.advertiserName || "";
  const resolvedCaption=verifiedPost?.adText || ad?.adText || "";
  const descriptionEvidence = extractDescriptionEvidence(resolvedCaption);

  const isVideoCreative = ad?.creativeType === "video" || platform === "youtube" || (platform === "meta" && forceVideo);
  const videoPoster = posterUrl || (isVideoCreative && isImageUrl(creativeUrl) ? creativeUrl : "");
  const creativeIsImage = ad?.creativeType === "image" ||
    (!isVideoCreative && Boolean(creativeUrl && isImageUrl(creativeUrl)));

  const statusEnglish = typeof navigator !== "undefined" && !navigator.language.toLowerCase().startsWith("fr");
  const youtubeCapture = platform === "youtube" && Boolean(directCaptureToken) && Boolean(youtubeVideoId);
  const localHost = typeof window !== "undefined" && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  const productionDirect = typeof window !== "undefined" &&
    ["https://ugcgrowth.io", "https://www.ugcgrowth.io"].includes(window.location.origin) &&
    process.env.NEXT_PUBLIC_UGC_DIRECT_CAPTURE_PRODUCTION === "1" &&
    Boolean(directCaptureToken);
  const localVideoImport = (platform === "instagram" || youtubeCapture) && !creativeIsImage && (localHost || productionDirect);

  useEffect(() => {
    if (!directCaptureToken) return;
    function onTransferError(event: Event) {
      const detail = (event as CustomEvent<{token?: string; message?: string}>).detail;
      if (detail?.token !== directCaptureToken) return;
      setStatus("error");
      setMessage(detail?.message ? "Transfert interrompu : " + detail.message : "Transfert interrompu. Relancez la capture depuis la vidéo.");
    }
    window.addEventListener("ugc-direct-transfer-error", onTransferError);
    return () => window.removeEventListener("ugc-direct-transfer-error", onTransferError);
  }, [directCaptureToken]);

  function selectLocalMedia(media: {file: File; capture: boolean} | null) {
    setLocalMedia(media);
    setAnalysisResult(null); setLibraryThumbnail("");
    setRecoveredPlaybackUrl("");
    setExtensionPlayerReady(false);
    setVerifiedPost(null);
    setStatus("ready");
    setMessage(media ? "Fichier prêt. Vérifiez le lecteur, puis lancez l’analyse." : "Préparez un fichier vidéo autorisé.");
  }

  function configuredWorker() {
    const worker = process.env.NEXT_PUBLIC_VIDEO_WORKER_URL;
    if (worker !== "https://ugc-growth-video-worker-staging-v190.up.railway.app")
      throw new Error("Service vidéo non configuré. Contactez UGC Growth.");
    return worker;
  }

  type VideoTickets = { transcription: string; visual: string; normalization?: string };

  async function requestVideoTickets(normalize = false): Promise<VideoTickets> {
    const response = await fetch("/api/worker-ticket", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({kind:"video", normalize}),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || typeof data?.transcription !== "string" ||
        typeof data?.visual !== "string" || (normalize && typeof data?.normalization !== "string"))
      throw new Error(data?.error || "Autorisation vidéo indisponible.");
    return data;
  }

  async function analyzeLocalVideo(mediaOverride?: {file: File; capture: boolean}, issuedTickets?: VideoTickets) {
    const media = mediaOverride || localMedia;
    if (!ad || !media) { setMessage("Préparez la capture ou choisissez le fichier original autorisé."); return; }
    if (status === "analyzing" && !mediaOverride) return;
    const {file, capture} = media;
    if (!file.size || file.size > 90 * 1024 * 1024 || !/\.(mp4|webm|mov|m4v|mpeg)$/i.test(file.name)) {
      setStatus("error"); setMessage("Vidéo invalide : MP4, WebM, MOV, M4V ou MPEG, maximum 90 Mo."); return;
    }
    setStatus("analyzing"); setMessage("Traitement du fichier local : audio, images et DATA…");
    setAnalysisResult(null); setLibraryThumbnail(""); setExtensionPlayerReady(false); setRecoveredPlaybackUrl(""); setVerifiedPost(null);
    const excerptNote = youtubeCapture && capture && ad.excerpt ? "Extrait limité aux 165 premières secondes de la vidéo YouTube. " : "";
    const provenance = capture
      ? excerptNote + "Capture autorisée d’un onglet, et non fichier original. Horodatages et variations de pixels relatifs à la capture : l’interface et les sons externes peuvent affecter les mesures. Ne pas aligner la rétention de la régie sur ces timecodes."
      : "Fichier original déclaré par l’utilisateur ; correspondance avec la publication non vérifiée automatiquement.";
    const language = REPORT_LANGUAGES[readPreferredLocale()];
    const notes = JSON.stringify({provenance, sourceUrl, adText: ad.adText || "", callToAction: ad.callToAction || "", advertiserName: ad.advertiserName || ""});
    async function readJson(response: Response, stage: string) {
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(`${stage} : HTTP ${response.status}`);
      return data;
    }
    try {
      const worker = configuredWorker();
      const tickets = issuedTickets || await requestVideoTickets();
      const audioForm = new FormData(); audioForm.append("file", file);
      let transcript = "";
      let transcriptSegments: Array<{start:number;end:number;text:string}> = [];
      let audioFailed = false;
      try {
        const audio = await readJson(await fetch(`${worker}/upload-transcribe`, {method:"POST",headers:{"X-UGC-Upload-Ticket":tickets.transcription},body:audioForm}), "Transcription");
        transcript = typeof audio.transcript === "string" ? audio.transcript.trim() : "";
        transcriptSegments = Array.isArray(audio.transcriptSegments) ? audio.transcriptSegments.filter((x:any) => Number.isFinite(x?.start) && Number.isFinite(x?.end) && x.start >= 0 && x.end >= x.start && typeof x.text === "string").slice(0,300) : [];
      } catch { audioFailed = true; }
      const visualForm = new FormData();
      visualForm.append("file",file); visualForm.append("transcript",transcript); visualForm.append("language",language);
      visualForm.append("context",JSON.stringify({sourcePlatform:platform, platform, creativeType:"video", notes, adText:ad.adText || "", advertiserName:ad.advertiserName || "", callToAction:ad.callToAction || ""}));
      const rawVisual = await readJson(await fetch(`${worker}/visual-analyze-upload`,{method:"POST",headers:{"X-UGC-Upload-Ticket":tickets.visual},body:visualForm}),"Analyse visuelle");
      if (!rawVisual.visualAnalysisAvailable) throw new Error("Le fichier local n’a pas fourni d’images exploitables. Aucun rapport synchronisé créé.");
      const {libraryThumbnail: preview, ...rawVisualReport} = rawVisual;
      const visual = sanitizeVisualReport(rawVisualReport);
      if (visual.videoIntelligenceV16) visual.videoIntelligenceV16 = {...visual.videoIntelligenceV16, limitations:[...(Array.isArray(visual.videoIntelligenceV16.limitations) ? visual.videoIntelligenceV16.limitations : []),provenance]};
      const data = await readJson(await fetch("/api/analyze-upload",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visualAnalysisAvailable:true,visualPayload:visual,transcript,transcriptSegments,platform,language,offer:ad.advertiserName || "",extraNotes:notes,uploadType:"video"})}),"Analyse créative");
      const diagnostic = data.diagnosticV15 ? {...data.diagnosticV15,limitations:[...(Array.isArray(data.diagnosticV15.limitations) ? data.diagnosticV15.limitations : []),provenance]} : data.diagnosticV15;
      const merged:AnalysisResult = {...data,...visual,diagnosticV15:diagnostic,transcript,transcriptSegments,analysisMode:transcript ? "video_audio" : "video_visual",sourceEvidence:extractDescriptionEvidence(ad.adText || "")};
      setLibraryThumbnail(platform === "youtube" ? "" : safeThumbnailDataUrl(preview));
      setAnalysisResult(platform==="instagram" ? checkInstagram(merged,Boolean(ad.advertiserName?.trim() || ad.callToAction?.trim())) : merged);
      setStatus("success"); setMessage(audioFailed ? "Analyse visuelle reçue ; transcription indisponible." : "Analyse du fichier local reçue. Le lecteur et les preuves utilisent ce même fichier.");
    } catch (error) {
      setStatus("error"); setMessage(error instanceof Error ? error.message : "Analyse du fichier local impossible.");
    }
  }

  // UGC_DIRECT_CAPTURE_V2 — local receiver or gated production receiver.
  async function acceptDirectCapture(file: File, input: HTMLInputElement) {
    if (!localVideoImport || !directCaptureToken || directCaptureStarted.current || status === "analyzing") return;
    directCaptureStarted.current = true;
    selectLocalMedia(null);
    setStatus("analyzing");
    setMessage("Capture directe reçue. Vérification locale de la durée et du signal audio…");
    try {
      if (!file.size || file.size > 90 * 1024 * 1024 || file.type !== "video/webm") throw new Error("Capture directe invalide.");
      setDirectRawFile(file);
      input.dataset.captureReceived = directCaptureToken;
      const tickets = productionDirect ? await requestVideoTickets(true) : undefined;
      const normalizeUrl = productionDirect ? configuredWorker() + "/normalize-capture" : "/api/local-capture-normalize";
      const normalizeHeaders: Record<string, string> = {"Content-Type":"video/webm"};
      if (tickets?.normalization) normalizeHeaders["X-UGC-Upload-Ticket"] = tickets.normalization;
      const response = await fetch(normalizeUrl, {
        method:"POST", headers:normalizeHeaders, body:file, signal:AbortSignal.timeout(150000),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.error || detail?.detail || `Normalisation HTTP ${response.status}`);
      }
      const duration = Number(response.headers.get("X-UGC-Duration"));
      const peakHeader = response.headers.get("X-UGC-Audio-Peak");
      const peak = Number(peakHeader);
      const blob = await response.blob();
      if (!Number.isFinite(duration) || duration <= 0 || duration > 185 || peakHeader === null || !Number.isFinite(peak) || peak <= -70 || peak > 0 || !blob.size || blob.size > 90 * 1024 * 1024) throw new Error("Signal audio ou durée non validés. Aucun envoi au moteur.");
      const prepared = new File([blob], file.name.replace(/\.webm$/, "-normalisee.webm"), {type:"video/webm"});
      const media = {file:prepared,capture:true};
      selectLocalMedia(media);
      await analyzeLocalVideo(media, tickets);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Préparation directe impossible.");
    }
  }

  async function startAnalysis() {
    if (directCaptureToken && !localVideoImport) {
      setStatus("error"); setMessage("Capture directe indisponible sur cet environnement. Utilisez l’import de fichier autorisé.");
      return;
    }
    if (localVideoImport) { await analyzeLocalVideo(); return; }
    if (!ad) {
      setStatus("error");
      setMessage(
        "Impossible de lire les données envoyées par l’extension."
      );
      return;
    }

    if (platform === "tiktok" && ad.source === "extension" && (
      ad.creativeType === "unknown" ||
      (ad.creativeType === "video" && !creativeUrl && !/^https:\/\/(?:[a-z0-9-]+\.)?tiktok\.com\/@[^/]+\/video\/\d+\/?(?:[?#]|$)/i.test(sourceUrl))
    )) {
      setStatus("error");
      setMessage("TikTok : média non confirmé. Ouvrez la publication individuelle ou lancez la vidéo avant de réessayer depuis l’extension. Si le fichier reste inaccessible, importez le MP4 original autorisé.");
      return;
    }

    if (!analysisUrl && !(platform === "meta" && isVideoCreative)) {
      setStatus("error");
      setMessage(
        "La publicité a bien été détectée, mais aucune URL exploitable n’a été transmise."
      );
      return;
    }

    if (isBlobUrl(analysisUrl) && !(platform === "meta" && isVideoCreative)) {
      setStatus("error");
      setMessage(
        `${platformLabel} a transmis une URL vidéo temporaire. La publicité est bien détectée, mais cette URL ne peut pas encore être analysée depuis un autre onglet.`
      );
      return;
    }

    setStatus("analyzing");
    setMessage("UGC Growth prépare et analyse la publicité…");
    setAnalysisResult(null); setLibraryThumbnail("");
    setRecoveredPlaybackUrl("");
    setVerifiedPost(null);

    try {
      const response = await fetch("/api/analyze-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          url: isVideoCreative && platform === "meta" && isBlobUrl(analysisUrl) ? sourceUrl : analysisUrl,
          sourceUrl,
          sourcePlatform: platform,
          platform,
          language: REPORT_LANGUAGES[readPreferredLocale()],
          advertiserName: ad.advertiserName || "",
          libraryId: ad.libraryId || "",
          adText: ad.adText || "",
          title: ad.title || "",
          callToAction: ad.callToAction || "",
          landingPage: ad.landingPage || "",
          publishedAt: ad.publishedAt || "",
          creativeUrl,
          creativeType: isVideoCreative ? "video" : (ad.creativeType || "unknown"),
          metadata: {
            source:
              ad.source ||
              sourceFromUrl ||
              "extension",
            capturedAt: ad.capturedAt || "",
            libraryId: ad.libraryId || ""
          }
        })
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error ||
            result?.detail ||
            result?.message ||
            "L’analyse n’a pas pu être lancée."
        );
      }

      const {mediaPlaybackUrl,verifiedPost:postMetadata,libraryThumbnail:preview,...report}=result || {};
      setRecoveredPlaybackUrl(typeof mediaPlaybackUrl==="string"?mediaPlaybackUrl:"");
      if (postMetadata && typeof postMetadata==="object") setVerifiedPost(postMetadata);
      setLibraryThumbnail(platform === "youtube" ? "" : safeThumbnailDataUrl(preview));
      setAnalysisResult(report);
      setStatus("success");
      setMessage(result?.analysisMode === "metadata_only"
        ? "Analyse partielle : seules les informations publicitaires ont été analysées. La vidéo n'a pas été décodée."
        : "L'analyse a été reçue du moteur UGC Growth.");


    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l’analyse."
      );
    }
  }

  useEffect(() => {
    if (!ad) {
      setStatus("error");
      return;
    }

    setStatus("ready");
    if (directCaptureToken && !localVideoImport) {
      setStatus("error"); setMessage("Capture directe indisponible sur cet environnement. Utilisez l’import de fichier autorisé.");
      return;
    }
    if (localVideoImport) {
      selectLocalMedia(null);
      if (directCaptureToken) {
        setStatus("preparing");
        setMessage("Transfert de votre vidéo. Gardez cette page ouverte.");
      }
      return;
    }

    if (hasStartedAutomatically.current) {
      return;
    }

    hasStartedAutomatically.current = true;

    const timeout = window.setTimeout(() => {
      void startAnalysis();
    }, 700);

    return () => {
      window.clearTimeout(timeout);
    };
    // Le lancement doit avoir lieu une seule fois après décodage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ad]);

  if (!mounted) {
return (
<main translate="no" className="notranslate mx-auto flex min-h-[70vh] w-full max-w-4xl items-center px-4 py-10">
<div className="w-full rounded-3xl border border-white/10 bg-[#151526] p-7">
<p className="text-sm text-white/60">
UGC Growth prépare l'import publicitaire...
</p>
</div>
</main>
);
}

if (!ad) {
    return (
      <main translate="no" className="notranslate mx-auto flex min-h-[70vh] w-full max-w-4xl items-center px-4 py-10">
        <div className="w-full rounded-3xl border border-red-500/20 bg-red-500/10 p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-red-300">
            Import impossible
          </p>

          <h1 className="mt-3 text-2xl font-semibold text-white">
            Publicité introuvable
          </h1>

          <p className="mt-3 text-sm leading-6 text-white/60">
            Les données envoyées par l’extension sont absentes ou
            invalides. Recharge l’extension Chrome, retourne dans Meta Ads
            Library et clique de nouveau sur « Analyser avec UGC Growth ».
          </p>
        </div>
      </main>
    );
  }

  return (
    <main translate="no" className={platform === "instagram" ? "notranslate w-full min-w-0 max-w-none px-4 py-10 lg:px-0 lg:py-2" : "notranslate mx-auto w-full max-w-6xl px-4 py-10"}>
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-purple-400">
          UGC Growth · Import publicitaire
        </p>

        <h1 className="mt-3 text-3xl font-bold text-white">
          {`Créatif ${platformLabel} détecté`}
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/55">
          Données transmises depuis l’extension. Les images et statistiques ne sont
          disponibles que si la source les autorise.
        </p>
        <label className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/75">
          Report language / Langue du rapport
          <select aria-label="Report language" value={reportLocale} onChange={e=>{const l=e.target.value as ReportLocale;savePreferredLocale(l);setReportLocale(l);}} className="rounded-lg border border-white/15 bg-neutral-900 p-2 text-white">
            <option value="fr">Français</option><option value="en-US">English (US)</option><option value="en-GB">English (UK)</option><option value="es">Español</option><option value="ar">العربية</option><option value="zh">中文</option>
          </select>
        </label>
        <p className="mt-1 text-xs text-white/55">Appliquée à la prochaine analyse / Applied to the next analysis.</p>
      </header>

      {(status === "analyzing" || status === "success" || status === "error" || (directCaptureToken && status === "preparing")) && (
        <div role="status" aria-live="polite" className={`mb-6 flex items-start gap-4 rounded-2xl border border-violet-500/25 bg-[#15131f] p-5 text-white shadow-lg ${(status === "preparing" || status === "analyzing") ? "sticky top-4 z-40" : ""}`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 text-sm font-black text-white">UG</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{
              status === "preparing" ? (statusEnglish ? "UGC Growth is receiving your video" : "UGC Growth reçoit votre vidéo") :
              status === "analyzing" ? (isVideoCreative ? (statusEnglish ? "UGC Growth is analyzing your video" : "UGC Growth analyse votre vidéo") : (statusEnglish ? "UGC Growth is analyzing your content" : "UGC Growth analyse votre contenu")) :
              status === "success" ? (analysisResult?.analysisMode === "metadata_only" ? (statusEnglish ? "Partial text analysis ready" : "Analyse textuelle partielle prête") : (statusEnglish ? "Your analysis is ready!" : "Votre analyse est prête !")) :
              (statusEnglish ? "Analysis interrupted" : "Analyse interrompue")
            }</p>
            <p className="mt-1 text-sm leading-6 text-white/75">{
              status === "preparing" || status === "analyzing"
                ? (statusEnglish ? "Please wait and keep this page open. There is no need to click again." : "Veuillez patienter et garder cette page ouverte. Inutile de cliquer à nouveau.")
                : status === "success" ? (statusEnglish ? "Your results are available below." : "Vous pouvez consulter vos résultats ci-dessous.")
                : (message || (statusEnglish ? "Retry the capture or upload an authorized video file." : "Relancez la capture depuis la vidéo ou importez son fichier autorisé."))
            }</p>
            {status === "error" && !localMedia && directCaptureToken && (
              <a className="mt-2 inline-block text-sm font-medium text-violet-300 underline" href="/dashboard/analyze-upload?mode=video">{statusEnglish ? "Upload an authorized file" : "Importer un fichier autorisé"}</a>
            )}
          </div>
          {(status === "preparing" || status === "analyzing") && (
            <span aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
          )}
        </div>
      )}
      <section className="grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="min-w-0 space-y-4">
          {analysisResult && analysisResult.analysisMode !== "image" ? (
            <VideoIntelligenceCoverage
              result={analysisResult}
              input="extension"
              hasLocalPlayer={extensionPlayerReady}
              platform={platform}
            />
          ) : null}
          <details
            key={analysisResult && analysisResult.analysisMode !== "image" ? "analyzed-source" : "captured-source"}
            open={!analysisResult || analysisResult.analysisMode === "image"}
            className="rounded-3xl border border-white/10 bg-[#151526] p-6"
          >
            <summary className="cursor-pointer text-lg font-semibold text-white marker:text-violet-300">
              <span className="inline-flex flex-wrap items-center gap-3">
                Données capturées
                <span className="rounded-full border border-purple-400/20 bg-purple-500/10 px-3 py-1 text-xs font-medium uppercase text-purple-200">{platform}</span>
              </span>
            </summary>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/35">
                Annonceur
              </p>
              <p className="mt-1 text-sm text-white">
                {resolvedAuthor || "Non confirmé"}
              </p>
            </div>

            {platform === "meta" ? (
              <div>
                <p className="text-xs uppercase tracking-wider text-white/35">
                  ID Meta
                </p>
                <p className="mt-1 text-sm text-white">
                  {ad.libraryId || "Non détecté"}
                </p>
              </div>
            ) : null}

            <div>
              <p className="text-xs uppercase tracking-wider text-white/35">
                Appel à l’action
              </p>
              <p className="mt-1 text-sm text-white">
                {ad.callToAction || "Non détecté dans le champ structuré"}
              </p>
              <p className="mt-1 text-xs leading-5 text-white/40">Un CTA écrit dans la description peut être présent même si aucun bouton n’a été détecté.</p>
            </div>

            {descriptionEvidence.websiteMentions.length ? (
              <div className="sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-white/35">
                  Site(s) cité(s) dans la description
                </p>
                <p className="mt-1 break-words text-sm text-cyan-200">
                  {descriptionEvidence.websiteMentions.join(" · ")}
                </p>
                <p className="mt-1 text-xs leading-5 text-white/45">
                  Indices de marque ou de destination, pas une confirmation de l'annonceur.
                </p>
              </div>
            ) : null}
            {descriptionEvidence.descriptionCtas.length ? (
              <div className="sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-white/35">
                  Appels à l’action dans la description
                </p>
                <ul className="mt-1 space-y-1 text-sm text-cyan-200">
                  {descriptionEvidence.descriptionCtas.map((cta) => (
                    <li key={cta}>• {cta}</li>
                  ))}
                </ul>
                <p className="mt-1 text-xs leading-5 text-white/45">
                  Mention écrite : pas un CTA confirmé à l'image ou à l'oral.
                </p>
              </div>
            ) : null}
            <div>
              <p className="text-xs uppercase tracking-wider text-white/35">
                Date de diffusion
              </p>
              <p className="mt-1 text-sm text-white">
                {ad.publishedAt || "Non détectée"}
              </p>
            </div>
          </div>

          {ad.title && <div className="mt-6"><p className="text-xs uppercase tracking-wider text-white/35">Titre transmis par l’extension</p><p className="mt-1 text-sm text-white">{ad.title}</p></div>}
          <div className="mt-6">
            <p className="text-xs uppercase tracking-wider text-white/35">
              {platform === "youtube" ? "Description de la vidéo" : "Texte publicitaire"}
            </p>

            <div className="mt-2 max-h-80 overflow-y-auto rounded-2xl border border-white/10 bg-black/15 p-4">
              <p className="whitespace-pre-wrap text-sm leading-6 text-white/70">
                {resolvedCaption || "Description de la publication non confirmée"}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/35">
                Landing page
              </p>

              {ad.landingPage ? (
                <a
                  href={ad.landingPage}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 block break-all text-sm text-purple-300 hover:text-purple-200"
                >
                  {ad.landingPage}
                </a>
              ) : (
                <p className="mt-1 text-sm text-white/45">
                  Non détectée
                </p>
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider text-white/35">
                Page source
              </p>

              {sourceUrl ? (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 block break-all text-sm text-purple-300 hover:text-purple-200"
                >
                  {platform === "tiktok"
                  ? "Ouvrir sur TikTok"
                  : platform === "youtube"
                    ? "Ouvrir sur YouTube"
                    : platform === "instagram"
                      ? "Ouvrir sur Instagram"
                      : "Ouvrir la publicité dans Meta Ads Library"}
                </a>
              ) : (
                <p className="mt-1 text-sm text-white/45">
                  Non détectée
                </p>
              )}
            </div>
          </div>
          </details>
        </div>

        <aside className="min-w-0 space-y-6">
          <div className="rounded-3xl border border-white/10 bg-[#12121D] p-6">
            <h2 className="text-lg font-semibold text-white">
              Créatif détecté
            </h2>
            {platform === "meta" && ad?.creativeType !== "video" ? (
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs leading-5 text-white/70">
                <input
                  type="checkbox"
                  checked={forceVideo}
                  onChange={(event) => {
                    setForceVideo(event.target.checked);
                    setAnalysisResult(null); setLibraryThumbnail("");
                    setStatus("ready");
                    setMessage("Type de créatif corrigé. Relance l’analyse pour utiliser ce choix.");
                  }}
                  className="h-4 w-4 accent-violet-500"
                />
                Cette publicité est une vidéo (la miniature ressemble à une photo)
              </label>
            ) : null}

             {localVideoImport && <div className="mt-4 space-y-3">
               {youtubeCapture && ad?.excerpt && (!localMedia || localMedia.capture) && <p>Capture YouTube limitée aux 2 min 45 premières secondes. Les résultats concernent cet extrait.</p>}
               {directCaptureToken && <><p className="text-xs text-violet-200">Capture directe autorisée : transfert, contrôle audio puis analyse automatique.</p><input hidden type="file" accept="video/webm" id="ugc-direct-capture-input-v2" data-capture-token={directCaptureToken} onChange={e => {const input=e.currentTarget; const file=input.files?.[0]; input.value=""; if(file) void acceptDirectCapture(file,input);}} /></>}

               {!directCaptureToken && <details className="rounded-xl border border-white/10 p-3">
                  <summary className="cursor-pointer text-xs text-white/65">Capture manuelle de secours (ouvre le sélecteur Chrome)</summary>
                  <LocalAuthorizedTabCapture disabled={status === "analyzing"} onStart={() => selectLocalMedia(null)} onFile={(file) => selectLocalMedia({file,capture:true})}/>
                </details>}
                <label className="block text-sm text-white/75">Ou sélectionner le fichier vidéo original autorisé
                 <input type="file" accept="video/mp4,video/webm,video/quicktime,video/mpeg,.m4v" disabled={status === "analyzing" || (Boolean(directCaptureToken) && status === "preparing")} className="mt-2 block w-full text-xs" onChange={e => {const file=e.target.files?.[0]; if(file) selectLocalMedia({file,capture:false}); e.target.value="";}}/>
               </label>
               {localMedia?.capture && localPreview ? <a href={localPreview} download={localMedia.file.name} className="block text-xs font-semibold text-violet-300">Télécharger la capture WebM normalisée</a> : directRawFile && directRawUrl ? <a href={directRawUrl} download={directRawFile.name} className="block text-xs font-semibold text-violet-300">Télécharger la capture WebM brute</a> : null}
                {localMedia && <p className="text-xs text-white/65">{localMedia.file.name} · {localMedia.capture ? "Capture d’onglet : timecodes et DATA propres à la capture, pas à l’original." : "Fichier original déclaré par l’utilisateur."}</p>}
             </div>}
             <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black/25">
               {localVideoImport ? (localPreview ? <video key={localPreview} src={localPreview} controls playsInline className="aspect-video w-full object-contain"/> : <p className="p-6 text-sm text-white/55">La capture directe arrive depuis l’extension Chrome. Vous pouvez aussi importer un fichier autorisé.</p>) : !externalMedia && [creativeUrl, videoPoster, posterUrl].some(src => src && !mediaAllowed(src, false)) ? <MediaConsentNotice/> : isVideoCreative && creativeUrl && !isImageUrl(creativeUrl) && !isBlobUrl(creativeUrl) ? (
                <video
                  src={creativeUrl}
                  controls
                  playsInline
                  className="aspect-video w-full object-contain"
                />
              ) : isVideoCreative && videoPoster ? (
                <div>
                  <img
                    src={videoPoster}
                    alt={`Miniature du contenu vidéo ${platformLabel}`}
                    className="aspect-video w-full object-contain"
                  />
                  <p className="px-4 py-3 text-xs text-amber-200/80">
                    Miniature uniquement : ce visuel ne prouve pas que le fichier vidéo est accessible ou analysé.
                  </p>
                </div>
              ) : creativeIsImage && (creativeUrl || posterUrl) ? (
                <img
                  src={creativeUrl || posterUrl}
                  alt="Créatif publicitaire statique détecté"
                  className="aspect-video w-full object-contain"
                />
              ) : creativeUrl ? (
                <video
                  src={creativeUrl}
                  controls
                  playsInline
                  className="aspect-video w-full object-contain"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-white/40">
                  {youtubeVideoId ? "Lecteur intégré YouTube disponible dans les résultats, sous réserve des restrictions de la source. Il ne fournit pas le fichier vidéo au moteur." : "Média non accessible depuis cette source. Les informations textuelles peuvent rester analysables."}
                </div>
              )}
            </div>

            
<div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center gap-3">
                <span
                  className={`h-3 w-3 rounded-full ${
                    status === "success"
                      ? "bg-emerald-400"
                      : status === "error"
                        ? "bg-red-400"
                        : status === "analyzing"
                          ? "animate-pulse bg-purple-400"
                          : "bg-white/30"
                  }`}
                />

                <p className="text-sm font-medium text-white">
                  {status === "analyzing"
                    ? "Analyse automatique en cours"
                    : status === "success"
                      ? analysisResult?.analysisMode === "metadata_only"
                        ? "Analyse textuelle partielle"
                        : "Import analysé"
                      : status === "error"
                        ? "L’analyse nécessite une vérification"
                        : "Préparation de l’import"}
                </p>
              </div>

              {message ? (
                <p className="mt-3 text-sm leading-6 text-white/60">
                  {message}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => void startAnalysis()}
               disabled={status === "analyzing" || (directCaptureToken && !localVideoImport) || (localVideoImport && !localMedia)}
               className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-5 py-3 text-sm font-semibold text-white transition hover:from-purple-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {status === "analyzing"
                ? "Analyse en cours…"
                : status === "error"
                  ? "Réessayer l’analyse"
                  : "Relancer l’analyse"}
            </button>
          </div>

          {analysisResult ? (
            <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-5">
              <p className="text-sm font-semibold text-emerald-100">
                Réponse reçue du moteur
              </p>

              <p className="mt-2 text-sm leading-6 text-emerald-100/70">
                {analysisResult.analysisMode === "metadata_only"
                  ? `La vidéo ${platformLabel} n’a pas été décodée. Seules les informations textuelles disponibles ont été analysées.`
                  : "Résultat reçu. Les données audio, visuelles et techniques sont indiquées séparément selon leur disponibilité."}
              </p>
            </div>
          ) : null}
        </aside>
      </section>
      {analysisResult && <SaveCreative previewFile={localVideoImport ? localMedia?.file : undefined} creative={{kind:"analysis",result:analysisResult,platform,advertiserName:resolvedAuthor,sourceUrl,creativeUrl:platform==="instagram"?"":creativeUrl,thumbnailDataUrl:libraryThumbnail,thumbnailUrl:videoPoster || (creativeIsImage ? posterUrl : ""),creativeType:isVideoCreative ? "video" : (ad.creativeType || "unknown"),adText:resolvedCaption,capturedAt:ad.capturedAt || ""}} />}
      {analysisResult && <PrintCreativeReport result={analysisResult} name={resolvedAuthor || platformLabel} />}
      {analysisResult && isVideoCreative && !extensionPlayerReady && !localVideoImport && (
        <div className="rounded-2xl border border-white/10 p-4 text-sm text-white/70">
          Si la source ne permet pas la lecture directe, utilisez le fichier vidéo original dont vous disposez légalement. Une nouvelle analyse de ce fichier évite de synchroniser un autre contenu avec les preuves existantes.
          <a href={`/dashboard/analyze-upload?mode=video&sourcePlatform=${encodeURIComponent(platform)}`} className="ml-2 underline text-violet-300">Analyser le fichier MP4</a>
        </div>
      )}
      {analysisResult ? (
        <AnalysisResults
          sourcePlatform={platform}
           videoName={localVideoImport && localMedia ? localMedia.file.name : sourceUrl || creativeUrl || ad.advertiserName}
          youtubeVideoId={localVideoImport ? undefined : youtubeVideoId}
          capturedCta={ad.callToAction}
          onPlayerReady={setExtensionPlayerReady}
           videoSrc={localVideoImport ? localPreview || undefined : platform === "instagram" ? recoveredPlaybackUrl || undefined : isVideoCreative && /^https?:/i.test(creativeUrl) && !isImageUrl(creativeUrl) ? creativeUrl : undefined}
          result={analysisResult}
          fallbackCreativeType={ad.creativeType}
        />
      ) : null}

      {analysisResult && analysisResult.analysisMode !== "image" ? (
        <AdPerformanceForVideo
          sourcePlatform={platform}
          key={`${platform}-ad-data:${ad.libraryId || creativeUrl || sourceUrl || "unknown"}`}
          videoName={`${resolvedAuthor || `Contenu ${platformLabel}`}${ad.libraryId ? ` · ID ${platformLabel} ${ad.libraryId}` : ""}`}
          analysis={analysisResult}
        />
      ) : null}

    </main>
  );
}
