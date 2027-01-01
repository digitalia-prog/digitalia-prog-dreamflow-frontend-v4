import { authorizePuce, readPuceBody, puceVideoBody, enforcePuceDailyQuota } from "@/lib/puceBridge";
import { recoverShortReel } from "@/lib/puceReel";
import sharp from "sharp";
import { workerFetch } from "@/lib/workerFetch";
import { enforceBetaQuota } from "@/lib/betaQuotaGuard";
import { localeFromHeader, REPORT_LANGUAGES } from "@/lib/ugcReportLocale";
import { cleanInstagramCapture } from "@/lib/ugcInstagramCapture";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { reviewCreativeAnalysis, safeFirstAnalysis } from "@/lib/adniaQualityReview";
import { sanitizeVisualReport } from "@/lib/ugcVisualGuard";
import { safeThumbnailDataUrl } from "@/lib/libraryThumbnail";
import {
  analyzeTranscript as analyzeMultimodal,
  visualEvidenceForAnalysis
} from "@/lib/adniaVideoAnalysis";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { PSYCHOLOGY_ANALYSIS_CORE } from "@/lib/psychologyCore";
import { extractDescriptionEvidence } from "@/lib/creativeSourceEvidence";

export const runtime = "nodejs";
export const maxDuration = 120;

const VIDEO_WORKER_URL =
  process.env.VIDEO_WORKER_URL ||
  "https://ugc-growth-video-worker-production.up.railway.app";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type Platform = "tiktok" | "youtube" | "instagram" | "facebook" | "other";

function detectPlatform(url: string): Platform {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const is = (domain: string) => host === domain || host.endsWith("." + domain);
    if (is("tiktok.com")) return "tiktok";
    if (is("youtube.com") || is("youtu.be")) return "youtube";
    if (is("instagram.com")) return "instagram";
    if (is("facebook.com") || is("fb.watch")) return "facebook";
  } catch { /* URL unavailable */ }
  return "other";
}

function normalizeOutputLanguage(value: string) {
  const lang = value.toLowerCase().trim();

  if (["en", "english", "anglais", "anglais us", "english us", "us english"].includes(lang)) return "English";
  if (["fr", "french", "français", "francais", "français fr", "french fr"].includes(lang)) return "French";
  if (["es", "spanish", "espagnol", "español"].includes(lang)) return "Spanish";
  if (["ar", "arabic", "arabe", "العربية"].includes(lang)) return "Arabic";
  if (["zh", "chinese", "中文", "chinois", "mandarin"].includes(lang)) return "Chinese";
  if (["de", "german", "allemand"].includes(lang)) return "German";
  if (["it", "italian", "italien"].includes(lang)) return "Italian";
  if (["pt", "portuguese", "portugais"].includes(lang)) return "Portuguese";

  return value || "French";
}

function extractYoutubeVideoId(url: string) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "").split("?")[0];
    }

    if (parsed.searchParams.get("v")) {
      return parsed.searchParams.get("v");
    }

    const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
    if (shortsMatch?.[1]) return shortsMatch[1];

    const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
    if (embedMatch?.[1]) return embedMatch[1];

    return null;
  } catch {
    return null;
  }
}

function cleanJsonString(value: string) {
  return value
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function asStringArray(value: any): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeAnalysis(parsed: any) {
  return {
    summary: parsed?.summary || "Analyse non disponible avec les éléments reçus.",
    hook: parsed?.hook || "Hook non déterminable avec les éléments reçus.",
    structure: parsed?.structure || "Structure non déterminable avec les éléments reçus.",
    angle: parsed?.angle || "Angle non déterminable avec les éléments reçus.",
    psychology: asStringArray(parsed?.psychology),
    strengths: asStringArray(parsed?.strengths),
    weaknesses: asStringArray(parsed?.weaknesses),
    recreateIdeas: asStringArray(parsed?.recreateIdeas),
    similarHooks: asStringArray(parsed?.similarHooks),
    similarAngles: asStringArray(parsed?.similarAngles),
    scriptPrompt: parsed?.scriptPrompt || "",
    // Conservé pour compatibilité avec les anciennes analyses, mais jamais inventé.
    viralScore: "",
    whyItWorks: asStringArray(parsed?.whyItWorks),
    howToBeat: asStringArray(parsed?.howToBeat),
    adsAngles: asStringArray(parsed?.adsAngles),
    creativeType: parsed?.creativeType || "Créatif non déterminé",
  };
}

async function transcribeVideoUrl(
  url: string,
  segments?: Array<{start: number; end: number; text: string}>
): Promise<string> {
  const res = await workerFetch(`${VIDEO_WORKER_URL}/transcribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, includeSegments: Boolean(segments) }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const error = data?.detail || data?.error || "Erreur transcription worker";
    const isAntiBot = /sign in|bot|login required|cookies/i.test(error);

    if (isAntiBot) {
      const err: any = new Error(error);
      err.isAntiBot = true;
      throw err;
    }

    throw new Error(error);
  }

  
  if (segments && Array.isArray(data?.transcriptSegments)) {
    for (const part of data.transcriptSegments) {
      if (
        Number.isFinite(part?.start) &&
        Number.isFinite(part?.end) &&
        part.start >= 0 &&
        part.end >= part.start &&
        typeof part.text === "string" &&
        part.text.trim()
      ) {
        segments.push({
          start: part.start,
          end: part.end,
          text: part.text.trim()
        });
      }
    }
  }

  return data?.transcript || "";
}

async function transcribeWithSupadata(
  url: string,
  segments: Array<{start: number; end: number; text: string}>,
  deadline = Date.now() + 35000
): Promise<string> {
  if (!process.env.SUPADATA_API_KEY) {
    throw new Error("SUPADATA_API_KEY manquante");
  }

  if (!/^https:\/\/www\.instagram\.com\/reel\/[\w-]{5,40}\/$/.test(url) && !extractYoutubeVideoId(url)) {
    throw new Error("Lien vidéo invalide");
  }

  // One bounded budget for both the initial request and async job polling.
  // Try native captions first, then generated transcription; do not request translation.
  const fetchTranscript = async (endpoint: string) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("Supadata transcript timeout");
    const response = await fetch(endpoint, {
      headers: { "x-api-key": process.env.SUPADATA_API_KEY! },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(remaining),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload) throw new Error("Supadata transcript unavailable (" + response.status + ")");
    return { status: response.status, payload };
  };
  const first = await fetchTranscript(`https://api.supadata.ai/v1/transcript?url=${encodeURIComponent(url)}&mode=auto&text=false`);
  let data = first.payload;
  if (first.status === 202 || typeof data?.jobId === "string") {
    const jobId = typeof data?.jobId === "string" ? data.jobId : "";
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(jobId)) throw new Error("Supadata invalid job ID");
    let completed = false;
    while (Date.now() + 1000 < deadline) {
      await new Promise<void>(resolve => setTimeout(resolve, 1000));
      const job = await fetchTranscript(`https://api.supadata.ai/v1/transcript/${encodeURIComponent(jobId)}`);
      if (job.payload.status === "failed") throw new Error("Supadata transcript job failed");
      if (job.payload.status === "completed") {
        data = job.payload.result && typeof job.payload.result === "object" ? job.payload.result : job.payload;
        completed = true;
        break;
      }
      if (!["queued", "active"].includes(job.payload.status)) throw new Error("Supadata invalid job status");
    }
    if (!completed) throw new Error("Supadata transcript job not completed within analysis budget");
  }

  if (Array.isArray(data?.content)) {
    for (const item of data.content) {
      if (
        Number.isFinite(item?.offset) &&
        Number.isFinite(item?.duration) &&
        item.offset >= 0 &&
        item.duration >= 0 &&
        typeof item.text === "string" &&
        item.text.trim()
      ) {
        segments.push({
          start: item.offset / 1000,
          end: (item.offset + item.duration) / 1000,
          text: item.text.trim()
        });
      }
    }
  }

  if (typeof data?.content === "string") return data.content;
  if (typeof data?.text === "string") return data.text;
  if (typeof data?.transcript === "string") return data.transcript;

  if (Array.isArray(data?.content)) {
    return data.content
      .map((item: any) => item?.text || item?.content || "")
      .filter(Boolean)
      .join(" ");
  }

  if (Array.isArray(data?.transcript)) {
    return data.transcript
      .map((item: any) => item?.text || item?.content || "")
      .filter(Boolean)
      .join(" ");
  }

  return "";
}

type AnalysisContext = {
  sourcePlatform?: string;
  advertiserName?: string;
  title?: string;
  adText?: string;
  callToAction?: string;
  landingPage?: string;
  libraryId?: string;
  creativeType?: string;
};

type VisualAnalysisPayload = {
  libraryThumbnail?: string;
  recoveredTranscript?: string;
  recoveredTranscriptSegments?: Array<{start:number;end:number;text:string}>;
  recoveredAudioStatus?: string;
  recoveredMediaUrl?: string;
  recoveredPost?: {advertiserName?:string;adText?:string};
  visualAnalysisAvailable: boolean;
  visualAnalysisNote?: string;
  durationSeconds?: number;
  frameCount?: number;
  visualTimeline?: Array<{
    frameIndex: number;
    timestampSeconds: number;
    timecode: string;
    label: string;
    observation: string;
    assessment: "strong" | "medium" | "weak" | "neutral";
    attentionRisk: "low" | "medium" | "high" | "unknown";
    evidence: "observed" | "estimated";
  }>;
  visualHook?: {
    observation?: string;
    assessment?: string;
    evidence?: string;
  };
  pacing?: {
    observation?: string;
    assessment?: string;
    evidence?: string;
  };
  proofAnalysis?: {
    status?: "observed" | "not_observed" | "unknown";
    observation?: string;
    evidenceSource?: "visual" | "audio" | "imported" | "none";
  };
  ctaAnalysis?: {
    status?: "explicit" | "implicit" | "absent" | "unknown";
    text?: string;
    frameIndex?: number | null;
    timestampSeconds?: number | null;
    timecode?: string;
    evidenceSource?: "visual" | "audio" | "imported" | "none";
    explanation?: string;
  };
  onScreenText?: string[];
  priorityFixes?: Array<{
    priority: number;
    diagnosis: string;
    evidence: string;
    action: string;
    test: string;
  }>;
  dataIntegrity?: {
    observed?: string[];
    estimated?: string[];
    imported?: string[];
    unavailableMetrics?: string[];
  };
};

async function analyzeVideoVisuallySafe(
  url: string,
  transcript: string,
  language: string,
  context: AnalysisContext,
  signal?: AbortSignal
): Promise<VisualAnalysisPayload> {
  try {
    const response = await workerFetch(`${VIDEO_WORKER_URL}/visual-analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, transcript, language, context }),
      signal,
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.visualAnalysisAvailable) {
      const reason = String(data?.detail || data?.visualAnalysisNote || "");
      const isYoutubeBlock = /HTTP Error 429|too many requests|sign in to confirm|not a bot|cookies/i.test(reason);
      return {
        visualAnalysisAvailable: false,
        visualAnalysisNote: isYoutubeBlock
          ? "YouTube bloque la récupération automatique de cette vidéo (limitation 429 ou vérification anti-bot). La transcription reste disponible ; pour les images et les données à 1 Hz, importe un fichier vidéo autorisé."
          : "Analyse des images indisponible pour cette source. La transcription peut être exploitée, mais les images n'ont pas été vérifiées.",
      };
    }

    return data as VisualAnalysisPayload;
  } catch (error: any) {
    return {
      visualAnalysisAvailable: false,
      visualAnalysisNote:
        "Le service visuel ne répond pas pour cette source. Le transcript peut rester disponible. Aucune donnée vidéo n'a été mesurée.",
    };
  }
}

// UGC_IMAGE_NORMALIZATION_V190: conversion serveur des formats non acceptés.
async function downloadImageAsDataUrl(imageUrl: string): Promise<string> {
  const response = await fetch(imageUrl, {
    method: "GET",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/138 Safari/537.36",
      Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      Referer: new URL(imageUrl).hostname.includes("tiktok") ? "https://www.tiktok.com/" : "https://www.facebook.com/",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(
      `Impossible de télécharger l’image (${response.status})`
    );
  }

  const contentType =
    response.headers.get("content-type")?.split(";")[0] || "image/jpeg";

  if (!contentType.startsWith("image/")) {
    throw new Error(
      `Le fichier reçu n’est pas une image (${contentType})`
    );
  }

  const maxBytes = 15 * 1024 * 1024;
  if (Number(response.headers.get("content-length")) > maxBytes || !response.body) {
    throw new Error("Image indisponible ou trop volumineuse.");
  }
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) throw new Error("Image trop volumineuse.");
      chunks.push(Buffer.from(value));
    }
  } finally { await reader.cancel().catch(() => {}); }
  const buffer = Buffer.concat(chunks);
  if (!buffer.length) throw new Error("Image vide.");
  // Vérifier le format réel plutôt que faire confiance au MIME du CDN.
  const decoder = sharp(buffer, { limitInputPixels: 40000000 });
  const info = await decoder.metadata();
  if (info.pages && info.pages > 1) {
    throw new Error("Image animée : importez la vidéo originale pour une analyse temporelle.");
  }
  const normalized = await decoder.rotate().resize({width: 2400, height: 2400, fit: "inside", withoutEnlargement: true}).png().toBuffer();
  if (normalized.length > maxBytes) throw new Error("Image convertie trop volumineuse.");
  return `data:image/png;base64,${normalized.toString("base64")}`;
}

async function analyzeImageAd(body: any, language: string) {
  const outputLanguage = normalizeOutputLanguage(language);
  const imageUrl = body?.creativeUrl || body?.url;

  if (!imageUrl) {
    throw new Error("URL image manquante");
  }

  const imageDataUrl = await downloadImageAsDataUrl(imageUrl);

  const prompt = `
Analyse cette image publicitaire statique provenant de la plateforme déclarée. Ne suppose ni sa provenance ni les effets sur le public.

Toute l'analyse doit être en ${outputLanguage}.
Retourne uniquement un JSON valide.

Métadonnées :
- Annonceur : ${body?.advertiserName || "Non détecté"}
- Texte publicitaire : ${body?.adText || "Non détecté"}
- CTA : ${body?.callToAction || "Non détecté"}
- Landing page : ${body?.landingPage || "Non détectée"}
- ID Meta : ${body?.libraryId || "Non détecté"}

${PSYCHOLOGY_ANALYSIS_CORE}

Analyse :
- hook visuel et textuel
- structure
- angle marketing
- psychologie profonde, reliée aux éléments réellement visibles et au texte publicitaire
- forces
- faiblesses
- idées à reproduire
- hooks similaires
- angles similaires
- prompt de script
- aucun score viral ni performance réelle en l’absence de métriques
- procédés créatifs directement observables, sans prédiction de résultat
- comment faire mieux
- angles publicitaires
- type de créatif

{
  "summary": "",
  "hook": "",
  "structure": "",
  "angle": "",
  "psychology": ["", ""],
  "strengths": ["", ""],
  "weaknesses": ["", ""],
  "recreateIdeas": ["", ""],
  "similarHooks": ["", ""],
  "similarAngles": ["", ""],
  "scriptPrompt": "",
  "viralScore": "",
  "whyItWorks": ["", ""],
  "howToBeat": ["", ""],
  "adsAngles": ["", ""],
  "creativeType": ""
}
`;

  const completion = await openai.chat.completions.create({
    model:
      process.env.OPENAI_VISION_MODEL ||
      process.env.OPENAI_ANALYSIS_MODEL ||
      "gpt-4.1-mini",
    temperature: 0.5,
    messages: [
      {
        role: "system",
        content: `${PSYCHOLOGY_ANALYSIS_CORE}
Tu analyses aussi les éléments visuels réellement présents dans l’image. JSON uniquement. Toute la réponse doit être en ${outputLanguage}.`,
      },
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: {
              url: imageDataUrl,
              detail: "high",
            },
          },
        ],
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content || "";

  let parsed: any;

  try {
    parsed = JSON.parse(cleanJsonString(raw));
  } catch {
    parsed = {};
  }

  return safeFirstAnalysis(normalizeAnalysis(parsed));
}


function isMetaExtensionAd(body: any): boolean {
  return ["meta", "facebook"].includes(String(body?.sourcePlatform || body?.platform || "").toLowerCase());
}

function isUsableDirectMetaVideoUrl(raw: unknown): boolean {
  if (typeof raw !== "string" || !/^https?:\/\//i.test(raw)) return false;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    if (host === "facebook.com" || host.endsWith(".facebook.com") ||
        host === "fb.me" || host.endsWith(".fb.me")) return false;
    if (/\.(jpe?g|png|webp|gif|avif)(?:$|[?#])/i.test(raw)) return false;
    return true;
  } catch {
    return false;
  }
}

function metaAnalysisContext(body: any): AnalysisContext {
  return {
    sourcePlatform: body?.sourcePlatform || body?.platform || "unknown",
    advertiserName: body?.advertiserName || "",
    title: body?.title || "",
    adText: body?.adText || "",
    callToAction: body?.callToAction || "",
    landingPage: body?.landingPage || "",
    libraryId: body?.libraryId || "",
    creativeType: body?.creativeType || "video",
  };
}

async function analyzeMetaMetadataOnly(body: any, language: string, reason: string) {
  // Aucun transcript audio fictif: seule la description publicitaire est utilisée.
  const context = metaAnalysisContext(body);
  const analysis = String(context.adText || context.callToAction || "").trim()
    ? safeFirstAnalysis(await analyzeMultimodal({ transcript: "", platform: context.sourcePlatform || "unknown", product: context.advertiserName || "", audience: "", notes: JSON.stringify(context), language, mode: "CREATOR" }))
    : normalizeAnalysis({});
  return NextResponse.json({
    platform: context.sourcePlatform || "unknown",
    language: normalizeOutputLanguage(language),
    ...analysis,
    creativeType: context.creativeType,
    analysisMode: "metadata_only",
    transcript: "",
    transcriptSegments: [],
    visualAnalysisAvailable: false,
    visualAnalysisNote: reason,
    visualTimeline: [],
    sourceEvidence: extractDescriptionEvidence(context.adText),
  });
}

export async function POST(req: Request) {
  // Retain only validated, timed readings for the authenticated bridge, never credentials or source URLs.
  let privateReading: Record<string,unknown> | undefined;
  let stage="source";
  try {
    // PUCE_BRIDGE_V1 — separate credential and quota. Ordinary user auth is unchanged.
    let body;
    const puceToken = req.headers.get("x-puce-token");
    if (puceToken !== null) {
      if (!authorizePuce(puceToken)) return NextResponse.json({ error: "Puce non autorisé." }, { status: 401 });
      let raw: unknown;
      try { raw = await readPuceBody(req); } catch { return NextResponse.json({ error: "Corps invalide." }, { status: 400 }); }
      const accepted = puceVideoBody(raw);
      if (!accepted) return NextResponse.json({ error: "Source vidéo non prise en charge par le pont Puce." }, { status: 422 });
      const denied = await enforcePuceDailyQuota();
      if (denied) return denied;
      body = accepted;
    } else {
      const sessionClient = await createSessionClient();
      const { data: { user: authenticatedUser }, error: sessionError } = await sessionClient.auth.getUser();
      if (sessionError || !authenticatedUser) {
        return NextResponse.json({ error: "Session requise. Reconnectez-vous." }, { status: 401 });
      }
      const quotaDenied = await enforceBetaQuota(`beta:analyze-video:user:${authenticatedUser.id}`, 5);
      if (quotaDenied) return quotaDenied;
      body = await req.json();
    }
    let { url } = body;
    // Known social page wins over form defaults. CDN URLs may carry declared extension source.
    const detectedSource = detectPlatform(String(body?.sourceUrl || url || ""));
    const declared = String(body?.sourcePlatform || body?.platform || "").toLowerCase().trim();
    const declaredSource = /^(meta|facebook)( |$)/.test(declared) ? "meta" : /^(youtube|google)([ _-]|$)/.test(declared) ? "youtube" : /^(tiktok|instagram)( |$)/.test(declared) ? declared.split(" ")[0] : "unknown";
    const sourcePlatform = detectedSource === "facebook" ? "meta" : detectedSource !== "other" ? detectedSource : declaredSource;
    body.sourcePlatform = sourcePlatform;
    body.platform = sourcePlatform;
    if (sourcePlatform === "instagram") Object.assign(body, cleanInstagramCapture(body));
    // Ignore placeholders, never send UI ellipses as ad copy.
    if (typeof body.adText !== "string" || !/[\p{L}\p{N}]/u.test(body.adText)) body.adText = "";
    if (sourcePlatform === "youtube") {
      const source = String(body.sourceUrl || url || "");
      const id = detectPlatform(source) === "youtube" ? extractYoutubeVideoId(source) : null;
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) url = `https://www.youtube.com/watch?v=${id}`;
    }
    const requestedLanguage = body?.language || body?.lang;
    const language = typeof requestedLanguage === "string" && requestedLanguage.trim() ? requestedLanguage.trim().slice(0,40) : REPORT_LANGUAGES[localeFromHeader(req.headers.get("accept-language"))];
    const instagramVideo = sourcePlatform === "instagram" && body?.creativeType !== "image";
    if (instagramVideo) {
      try {
        const post = new URL(String(body.sourceUrl || url || ""));
        if (post.protocol !== "https:" || !["instagram.com","www.instagram.com","m.instagram.com"].includes(post.hostname) || post.username || post.password || (post.port && post.port !== "443") || !/^\/(?:p|reels?|tv)\/[A-Za-z0-9_-]{5,40}\/?$/.test(post.pathname)) throw new Error("post");
        // Canonical publication wins over temporary CDN URLs and unrelated profile media.
        url = `https://www.instagram.com${post.pathname.replace(/^\/reels\//, "/reel/")}`;
      } catch {return NextResponse.json({error:"Ouvrez la publication Instagram précise (Reel ou post), pas le profil, puis relancez l’analyse."},{status:422});}
    }

    const isMetaAd = isMetaExtensionAd(body);
    const isMetaVideo = isMetaAd && body?.creativeType === "video";
    if (isMetaVideo && !isUsableDirectMetaVideoUrl(url)) {
      return analyzeMetaMetadataOnly(body, language,
        "La publicité Meta a fourni du texte ou une miniature, mais aucun fichier vidéo directement exploitable. Aucune parole ni image vidéo n'a été analysée.");
    }

    if (!url) {
      return NextResponse.json({ error: "Lien manquant" }, { status: 400 });
    }

    if (
      body?.creativeType === "image" &&
      (body?.creativeUrl || body?.url)
    ) {
      const analysis = await analyzeImageAd(body, language);

      return NextResponse.json({
        platform: body?.sourcePlatform || body?.platform || "unknown",
        language: normalizeOutputLanguage(language),
        transcript: "",
        analysisMode: "image",
        sourceEvidence: extractDescriptionEvidence(body?.adText),
        ...analysis,
        creativeType: "image",
      });
    }

    const platform = detectPlatform(url);

    if (platform === "facebook") {
      if (isMetaAd) {
        return analyzeMetaMetadataOnly(body, language,
          "Le lien de la bibliothèque Meta ne donne pas accès au fichier vidéo. Analyse limitée aux informations de l'annonce.");
      }
      return NextResponse.json(
        { error: "Facebook non supporté via lien. Upload la vidéo.", fallback: "upload" },
        { status: 422 }
      );
    }

    const transcriptSegments: Array<{start: number; end: number; text: string}> = [];
    let transcript = "";

    try {
      if (!instagramVideo) transcript =
        platform === "youtube"
          ? await transcribeWithSupadata(url, transcriptSegments)
          : await transcribeVideoUrl(url, transcriptSegments);
    } catch (err: any) {
      const reason = err instanceof Error && /^Supadata (?:transcript unavailable \(\d{3}\)|transcript timeout|invalid job ID|transcript job failed|invalid job status|transcript job not completed within analysis budget)$/.test(err.message) ? err.message : err instanceof Error ? err.name : "UnknownError";
      console.warn("ADNIA_AUDIO_UNAVAILABLE", { platform, reason });
      transcript = "";
      transcriptSegments.length = 0;
    }

    const analysisContext: AnalysisContext = isMetaAd
      ? metaAnalysisContext(body)
      : {
          sourcePlatform: body?.sourcePlatform || body?.platform || platform,
          advertiserName: body?.advertiserName || "",
          title: body?.title || "",
          adText: body?.adText || "",
          callToAction: body?.callToAction || "",
          landingPage: body?.landingPage || "",
          libraryId: body?.libraryId || "",
          creativeType: body?.creativeType || "video",
        };

    const privateReel = puceToken !== null && instagramVideo && url.startsWith("https://www.instagram.com/reel/");
    const mediaDeadline = Date.now()+70000;
    let visualAnalysis = await analyzeVideoVisuallySafe(
      url, transcript, language, analysisContext, privateReel ? AbortSignal.timeout(16000) : undefined
    );
    let reelSource: "visual" | "audio" | undefined;
    if (privateReel && !visualAnalysis.visualAnalysisAvailable) {
      const reference=req.headers.get("x-puce-reference-seconds");
      const recovery=await recoverShortReel(url,language,mediaDeadline,transcribeWithSupadata,
        reference===null ? undefined : Number(reference));
      if (recovery.kind==="failed") {
        return NextResponse.json({error:"Lecture du Reel indisponible.",reelReason:recovery.reason,fallback:"upload"},{status:422});
      }
      reelSource=recovery.kind;
      if (recovery.kind==="visual") {
        visualAnalysis={visualAnalysisAvailable:true, visualTimeline:recovery.timeline,
          durationSeconds:recovery.duration,visualAnalysisNote:"Repères visuels IA indicatifs. Audio non analysé."};
      } else {
        transcriptSegments.push(...recovery.segments);
        transcript=recovery.segments.map(s=>s.text).join(" ");
        visualAnalysis={visualAnalysisAvailable:false,visualAnalysisNote:"Transcription seule. Images indisponibles."};
      }
    }
    const {recoveredTranscript,recoveredTranscriptSegments,recoveredAudioStatus,recoveredMediaUrl,recoveredPost,libraryThumbnail,...visualReport}=visualAnalysis;
    let mediaPlaybackUrl="";
    let verifiedPost: {advertiserName?:string;adText?:string} | undefined;
    if (instagramVideo && visualAnalysis.visualAnalysisAvailable) {
      transcript=typeof recoveredTranscript==="string"?recoveredTranscript:"";
      transcriptSegments.length=0;
      if (transcript && Array.isArray(recoveredTranscriptSegments)) {
        for (const s of recoveredTranscriptSegments.slice(0,300)) if (Number.isFinite(s?.start)&&Number.isFinite(s?.end)&&s.start>=0&&s.end>=s.start&&typeof s.text==="string"&&s.text.trim()) transcriptSegments.push({start:s.start,end:s.end,text:s.text.trim()});
      }
      if (recoveredPost) {
        const clean=cleanInstagramCapture({platform:"instagram",adText:recoveredPost.adText||"",advertiserName:recoveredPost.advertiserName||"",title:""});
        if (clean.adText) {analysisContext.adText=clean.adText; body.adText=clean.adText;}
        if (clean.advertiserName) {analysisContext.advertiserName=clean.advertiserName; body.advertiserName=clean.advertiserName;}
        verifiedPost={advertiserName:analysisContext.advertiserName,adText:analysisContext.adText};
      }
      try {const u=new URL(recoveredMediaUrl||"");if(u.protocol==="https:"&&!u.username&&!u.password&&(!u.port||u.port==="443")&&["cdninstagram.com","fbcdn.net"].some(h=>u.hostname===h||u.hostname.endsWith("."+h)))mediaPlaybackUrl=u.href;}catch{}
      if (!reelSource) console.info("[UGC Growth] Instagram même média",{audio:recoveredAudioStatus||"worker_update_required",readerCandidate:Boolean(mediaPlaybackUrl)});
    }
    if (!transcript.trim() && !visualAnalysis.visualAnalysisAvailable) {
      if (instagramVideo) return NextResponse.json({error:"Le média de cette publication Instagram n’a pas pu être vérifié. Importez le fichier original autorisé.",fallback:"upload"},{status:422});
      if (String(analysisContext.adText || "").trim() || String(analysisContext.callToAction || "").trim()) {
        return analyzeMetaMetadataOnly({ ...body, sourcePlatform: analysisContext.sourcePlatform || platform }, language,
          "Aucune parole ni image vidéo décodée. Analyse limitée aux métadonnées publicitaires capturées.");
      }
      return NextResponse.json({ error: `Aucune parole ni image vidéo accessible sur ${sourcePlatform}. Le titre seul ne permet pas une analyse créative. Importe le fichier vidéo original si tu en disposes.`, fallback: "upload" }, { status: 422 });
    }
    

    if (privateReel) {
      const timeline=(visualReport.visualTimeline || []).filter(t=>t?.evidence==="observed" &&
        typeof t.observation==="string" && t.observation.trim() && typeof t.timecode==="string" &&
        /^[0-9]{1,3}:[0-5][0-9](?:[.][0-9]+)?$/.test(t.timecode))
        .slice(0,12).map(t=>({timecode:t.timecode,observation:t.observation.slice(0,350),evidence:"observed"}));
      if (timeline.length || transcriptSegments.length) {
        privateReading={platform:"instagram",analysisMode:transcriptSegments.length?"video_audio":"video_visual",
          visualAnalysisAvailable:!!timeline.length,visualTimeline:timeline,transcriptSegments,
          ...(reelSource ? {reelSource} : {}),readingOnly:true};
      }
    }
    stage="analysis";
    const networkReview = /^(?:instagram(?:reels?)?|ig|tiktok(?:ads)?|youtube(?:shorts?)?|yt(?:shorts?)?|meta(?:ads(?:library)?)?|facebook(?:ads|reels?)?|fb)$/i.test(String(analysisContext.sourcePlatform || platform).replace(/[\s_-]+/g,""));
    const {libraryThumbnail: _preview, ...visualForAnalysis} = visualAnalysis;
    const visualContext = visualEvidenceForAnalysis(
      visualForAnalysis,
      transcriptSegments,
      networkReview
    );

    const firstResult = await analyzeMultimodal({
      transcriptSegments,
      transcript,
      visualContext,
      platform: analysisContext.sourcePlatform || platform,
      product: analysisContext.advertiserName || "",
      audience: "",
      notes: JSON.stringify({
        title: analysisContext.title || "",
        adText: analysisContext.adText || "",
        callToAction: analysisContext.callToAction || "",
        landingPage: analysisContext.landingPage || ""
      }),
      language,
      mode: "CREATOR",
    });

    stage="review";
    const { analysis, qualityReview } = await reviewCreativeAnalysis({
      openai,
      analysis: firstResult,
      networkReview,
      transcript,
      visualContext,
      transcriptSegments,
      sourceContext: JSON.stringify(analysisContext),
      language: normalizeOutputLanguage(language),
    });

    stage="response";
    return NextResponse.json({
      platform: analysisContext.sourcePlatform || platform,
      language: normalizeOutputLanguage(language),
      ...analysis,
      ...(networkReview && !analysis.networkReading ? {creativeType:"",networkReading:{profile:"",cards:[]}} : {}),
      ...sanitizeVisualReport(visualReport),
      ...(sourcePlatform !== "youtube" && safeThumbnailDataUrl(libraryThumbnail) ? {libraryThumbnail: safeThumbnailDataUrl(libraryThumbnail)} : {}),
      ...(instagramVideo ? {mediaPlaybackUrl, verifiedPost, audioRecoveryStatus:reelSource==="audio"?"transcribed":recoveredAudioStatus||"unavailable"} : {}),
      ...(reelSource ? {reelSource} : {}),
      analysisMode: transcript ? "video_audio" : "video_visual",
      qualityReview,
      transcriptSegments,
      sourceEvidence: extractDescriptionEvidence(body?.adText),
      transcript,
    });
  } catch (err: any) {
    if (privateReading) {
      console.warn("[UGC Growth] Timed reading only",{stage,status:Number.isInteger(err?.status)?err.status:0});
      return NextResponse.json(privateReading,{headers:{"Cache-Control":"no-store"}});
    }
    if (req.headers.has("x-puce-token")) {
      return NextResponse.json({error:"Lecture indisponible."},{status:500});
    }
    return NextResponse.json(
      { error: err.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
