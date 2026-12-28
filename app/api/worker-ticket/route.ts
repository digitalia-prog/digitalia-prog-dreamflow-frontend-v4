import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { enforceBetaQuota } from "@/lib/betaQuotaGuard";
import { Redis } from "@upstash/redis";
import { randomBytes, createHash } from "node:crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Session requise." }, { status: 401 });
    // Same-origin browser calls only; missing Origin is allowed for authenticated server clients.
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== new URL(request.url).host &&
        new URL(origin).host !== request.headers.get("host")) {
      return NextResponse.json({ error: "Origine non autorisée." }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    if (!body || (body.kind !== "video" && body.kind !== "audio")) {
      return NextResponse.json({ error: "Type de fichier invalide." }, { status: 400 });
    }
    const normalize = body.kind === "video" && body.normalize === true;
    if (normalize && process.env.NEXT_PUBLIC_UGC_DIRECT_CAPTURE_PRODUCTION !== "1") {
      return NextResponse.json({ error: "Capture directe temporairement indisponible." }, { status: 503 });
    }
    if (!process.env.UGC_WORKER_SECRET || process.env.UGC_WORKER_SECRET.length < 64 ||
        !process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      return NextResponse.json({ error: "Service vidéo temporairement indisponible." }, { status: 503 });
    }
    // Separate cost guard before expensive Railway uploads. Existing final-analysis quotas remain unchanged.
    const denied = await enforceBetaQuota(`beta:worker-preparation:user:${user.id}`, 10);
    if (denied) return denied;
    const redis = Redis.fromEnv();
    async function issue(path: string) {
      const ticket = randomBytes(32).toString("hex");
      const digest = createHash("sha256").update(ticket).digest("hex");
      const stored = await redis.set(`ugc:worker:ticket:v190:${path}:${digest}`, "1", { ex: 900, nx: true });
      if (stored !== "OK") throw new Error("Ticket storage unavailable");
      return ticket;
    }
    const transcription = await issue("/upload-transcribe");
    const visual = body.kind === "video" ? await issue("/visual-analyze-upload") : null;
    const normalization = normalize ? await issue("/normalize-capture") : null;
    return NextResponse.json({ transcription, visual, normalization }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("[WORKER_TICKET_UNAVAILABLE]");
    return NextResponse.json({ error: "Autorisation vidéo temporairement indisponible." }, { status: 503 });
  }
}
