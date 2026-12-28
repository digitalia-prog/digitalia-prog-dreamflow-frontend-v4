import { workerFetch } from "@/lib/workerFetch";
import { enforceBetaQuota } from "@/lib/betaQuotaGuard";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { analyzeTranscript, visualEvidenceForAnalysis } from "@/lib/adniaVideoAnalysis";
import { reviewCreativeAnalysis } from "@/lib/adniaQualityReview";

export const runtime = "nodejs";
export const maxDuration = 300;

const VIDEO_WORKER_URL =
  process.env.VIDEO_WORKER_URL ||
  "https://ugc-growth-video-worker-production.up.railway.app";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function toText(value: FormDataEntryValue | null, fallback = "-") {
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
}

function normalizeOutputLanguage(value: string) {
  const lang = value.toLowerCase().trim();

  if (["en", "english", "anglais"].includes(lang)) return "English";
  if (["fr", "french", "français", "francais"].includes(lang)) return "French";
  if (["es", "spanish", "espagnol"].includes(lang)) return "Spanish";
  if (["ar", "arabic", "arabe"].includes(lang)) return "Arabic";
  if (["zh", "chinese", "中文", "chinois"].includes(lang)) return "Chinese";

  return value || "French";
}


async function transcribeUploadWithWorker(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await workerFetch(`${VIDEO_WORKER_URL}/upload-transcribe`, {
    method: "POST",
    body: formData,
  });

  const raw = await response.text();
  let data: any = null;

  if (raw.trim()) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const compact = raw.replace(/\s+/g, " ").trim().slice(0, 220);
    throw new Error(
      data?.detail ||
        data?.error ||
        compact ||
        `Erreur worker upload transcription (${response.status})`
    );
  }

  if (!data) {
    throw new Error("Réponse worker upload transcription illisible");
  }

  return typeof data?.transcript === "string" ? data.transcript : "";
}

export async function POST(req: NextRequest) {
  try {
    const sessionClient = await createSessionClient();
    const { data: { user: authenticatedUser }, error: sessionError } = await sessionClient.auth.getUser();
    if (sessionError || !authenticatedUser) {
      return NextResponse.json({ error: "Session requise. Reconnectez-vous." }, { status: 401 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY manquante" },
        { status: 500 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    const isTranscriptRequest = contentType.includes("application/json");

    let file: File | null = null;
    let suppliedTranscript = "";
    let visualAnalysisAvailable = false;
    let visualContext = "";
    let awaitedSegments: Array<{start:number;end:number;text:string}> = [];
    let platform = "TikTok";
    let product = "-";
    let audience = "-";
    let notes = "-";
    let mode = "CREATOR";
    let language = "French";

    if (isTranscriptRequest) {
      const body = await req.json().catch(() => null);

      if (!body || typeof body !== "object") {
        return NextResponse.json(
          { error: "Corps JSON invalide" },
          { status: 400 }
        );
      }

      const jsonText = (value: unknown, fallback = "-") =>
        typeof value === "string" && value.trim() ? value.trim() : fallback;

      suppliedTranscript = jsonText(body.transcript, "");
      awaitedSegments = Array.isArray(body.transcriptSegments) ? body.transcriptSegments.filter((x:any) =>
        Number.isFinite(x?.start) && Number.isFinite(x?.end) && x.end >= x.start && typeof x?.text === "string"
      ).slice(0,300).map((x:any) => ({start:x.start,end:x.end,text:x.text.slice(0,350)})) : [];
      visualContext = visualEvidenceForAnalysis(body.visualPayload, Array.isArray(body.transcriptSegments) ? body.transcriptSegments : [],/^(?:instagram(?:reels?)?|ig|tiktok(?:ads)?|youtube(?:shorts?)?|yt(?:shorts?)?|meta(?:ads(?:library)?)?|facebook(?:ads|reels?)?|fb)$/i.test(jsonText(body.platform,"TikTok").replace(/[\s_-]+/g,"")));
      visualAnalysisAvailable = !!visualContext;
      platform = jsonText(body.platform, "TikTok");
      product =
        jsonText(body.product, "") || jsonText(body.offer, "-");
      audience = jsonText(body.audience, "-");
      notes =
        jsonText(body.notes, "") || jsonText(body.extraNotes, "-");
      mode = jsonText(body.mode, "CREATOR");
      language = jsonText(body.language, "French");
    } else {
      const formData = await req.formData();

      file = formData.get("file") as File | null;
      platform = toText(formData.get("platform"), "TikTok");
      product =
        toText(formData.get("product"), "") || toText(formData.get("offer"), "-");
      audience = toText(formData.get("audience"), "-");
      notes =
        toText(formData.get("notes"), "") ||
        toText(formData.get("extraNotes"), "-");
      mode = toText(formData.get("mode"), "CREATOR");
      language = toText(formData.get("language"), "French");
    }

    const requestMode = mode === "AGENCY" ? "AGENCY" : "CREATOR";
    const betaLimit = requestMode === "AGENCY" ? 10 : 5;

    const quotaDenied = await enforceBetaQuota(`beta:analyze-upload:user:${authenticatedUser.id}:${requestMode}`,
      betaLimit);
    if (quotaDenied) return quotaDenied;

    let transcript = suppliedTranscript;

    if (isTranscriptRequest) {
      if (!transcript.trim() && !visualAnalysisAvailable) {
        return NextResponse.json(
          { error: "Transcript manquant" },
          { status: 400 }
        );
      }
    } else {
      // Compatibilite avec les anciens clients et les petits fichiers.
      if (!file) {
        return NextResponse.json(
          { error: "Aucun fichier uploadé" },
          { status: 400 }
        );
      }

      const allowedTypes = [
        "video/mp4",
        "video/webm",
        "video/mpeg",
        "video/quicktime",
        "video/x-m4v",
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/mp4",
        "audio/m4a",
        "audio/x-m4a",
        "audio/webm",
        "audio/ogg",
      ];

      const fileName = file.name || "";
      const fileType = file.type || "";
      const allowedExtensions = /\.(mp4|mov|webm|mpeg|mp3|wav|m4a|ogg)$/i;

      const isAllowedFile =
        allowedTypes.includes(fileType) || allowedExtensions.test(fileName);

      if (!isAllowedFile) {
        return NextResponse.json(
          {
            error: "Format non supporté",
            details:
              "Utilise MP4, MOV, WEBM, MP3, WAV ou M4A. La vidéo n’est pas stockée.",
            type: fileType || "unknown",
          },
          { status: 400 }
        );
      }

      transcript = await transcribeUploadWithWorker(file);
    }

    if (!transcript.trim() && !visualAnalysisAvailable) {
      return NextResponse.json(
        {
          error: "Transcript vide",
          details:
            "Le fichier a bien été reçu, mais aucune parole exploitable n’a été détectée.",
        },
        { status: 422 }
      );
    }

    const firstResult = transcript.trim() || visualContext ? await analyzeTranscript({
      visualContext,
      transcriptSegments: awaitedSegments,
      transcript,
      platform,
      product,
      audience,
      notes,
      language,
  mode: requestMode,
    }) : { transcript: "", summary: "Analyse audio indisponible : aucune parole détectée.", hook: "", structure: "", angle: "", psychology: [], strengths: [], weaknesses: [], recreateIdeas: [], similarHooks: [], similarAngles: [], scriptPrompt: "", viralScore: "", whyItWorks: [], howToBeat: [], adsAngles: [], creativeType: "" };

    // ADNIA V1.8.2 : relecture critique multimodale, sans modifier le worker ni les droits Agency.
    const { analysis: result, qualityReview } = await reviewCreativeAnalysis({
      openai,
      analysis: firstResult,
      networkReview: /^(?:instagram(?:reels?)?|ig|tiktok(?:ads)?|youtube(?:shorts?)?|yt(?:shorts?)?|meta(?:ads(?:library)?)?|facebook(?:ads|reels?)?|fb)$/i.test(platform.replace(/[\s_-]+/g,"")),
      transcript,
      visualContext,
      transcriptSegments: awaitedSegments,
      language: normalizeOutputLanguage(language),
    });
    return NextResponse.json({
      success: true,
      noStorage: true,
      platform,
      language: normalizeOutputLanguage(language),
      ...result,
      ...(/^(?:instagram(?:reels?)?|ig|tiktok(?:ads)?|youtube(?:shorts?)?|yt(?:shorts?)?|meta(?:ads(?:library)?)?|facebook(?:ads|reels?)?|fb)$/i.test(platform.replace(/[\s_-]+/g,"")) && !result.networkReading ? {creativeType:"",networkReading:{profile:"",cards:[]}} : {}),
      qualityReview,
      transcript,
    });
  } catch (err: any) {
    console.error("Erreur API analyze-upload:", err);

    return NextResponse.json(
      {
        error: "Erreur serveur analyse upload",
        details: err?.message || "Erreur inconnue",
      },
      { status: 500 }
    );
  }
}
