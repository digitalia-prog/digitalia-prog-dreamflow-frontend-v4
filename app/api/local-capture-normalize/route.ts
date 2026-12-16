import { createClient } from "@/lib/supabase/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, open, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Diagnostic volontairement local. Ne pas activer en production.
export const runtime = "nodejs";
const run = promisify(execFile);
const MAX_BYTES = 90 * 1024 * 1024;
let busy = false;

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const host = request.headers.get("host") || "";
  const origin = request.headers.get("origin") || "";
  const allowed = ["localhost:3000", "127.0.0.1:3000", "[::1]:3000"];
  if (process.env.UGC_LOCAL_CAPTURE_NORMALIZE !== "1" || !allowed.includes(host) || origin !== `http://${host}`) {
    return error("Normalisation locale indisponible.", 404);
  }
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return error("Reconnectez-vous à UGC Growth.", 401);
  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("video/webm")) return error("Fichier WebM requis.", 415);
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) return error("Capture trop volumineuse.", 413);
  if (!request.body) return error("Capture vide.", 400);
  if (busy) return error("Une capture est déjà en cours de préparation.", 429);
  busy = true;
  let dir: string | undefined;
  try {
    dir = await mkdtemp(join(tmpdir(), "ugc-local-capture-"));
    const input = join(dir, "capture.webm");
    const output = join(dir, "normalized.webm");
    const reader = request.body.getReader();
    const file = await open(input, "wx", 0o600);
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BYTES) {
          await reader.cancel().catch(() => undefined);
          return error("Capture trop volumineuse.", 413);
        }
        await file.writeFile(value);
      }
    } finally { await file.close(); reader.releaseLock(); }
    if (!total) return error("Capture vide.", 400);
    // Matroska/WebM seulement; pas de réseau, pas de réencodage, pas de shell.
    await run("ffmpeg", ["-nostdin", "-hide_banner", "-loglevel", "error", "-protocol_whitelist", "file,pipe", "-f", "matroska", "-i", input, "-map", "0:v:0", "-map", "0:a:0", "-c", "copy", "-map_metadata", "-1", "-map_chapters", "-1", "-f", "webm", "-y", output], { timeout: 60000, maxBuffer: 1024 * 1024 });
    const probe = await run("ffprobe", ["-v", "error", "-protocol_whitelist", "file,pipe", "-show_entries", "format=duration:stream=codec_type", "-of", "json", output], { timeout: 15000, maxBuffer: 1024 * 1024 });
    const data = JSON.parse(probe.stdout);
    const duration = Number(data.format?.duration);
    if (!Number.isFinite(duration) || duration <= 0 || duration > 185 || !data.streams?.some((s: {codec_type: string}) => s.codec_type === "video") || !data.streams?.some((s: {codec_type: string}) => s.codec_type === "audio")) {
      return error("Durée ou pistes de capture invalides. Aucun envoi au moteur.", 422);
    }
    // UGC_LOCAL_AUDIO_GUARD_V1: check the decoded signal, not just track presence.
    // Peak <= -70 dBFS throughout is effectively silent. This is not speech detection.
    const audio = await run("ffmpeg", [
      "-nostdin", "-hide_banner", "-loglevel", "info", "-nostats", "-xerror",
      "-protocol_whitelist", "file,pipe", "-f", "matroska", "-i", output,
      "-map", "0:a:0", "-vn", "-sn", "-dn", "-af", "volumedetect", "-f", "null", "-",
    ], { timeout: 30000, maxBuffer: 1024 * 1024 });
    const peakMatch = audio.stderr.match(/max_volume:\s*(-?(?:\d+(?:\.\d+)?|inf))\s*dB/i);
    const peak = peakMatch?.[1].toLowerCase() === "-inf" ? -Infinity : Number(peakMatch?.[1]);
    if (!peakMatch || Number.isNaN(peak) || peak === Infinity) {
      return error("Signal audio non vérifiable. Aucun envoi au moteur. Recommencez la capture.", 422);
    }
    if (peak <= -70) {
      return error("Capture silencieuse détectée. Activez le son Instagram, vérifiez le partage audio de l’onglet et recommencez. Aucun quota IA consommé par la préparation.", 422);
    }
    const size = (await stat(output)).size;
    if (size > MAX_BYTES || !size) return error("Fichier normalisé invalide.", 422);
    const bytes = new Uint8Array(await readFile(output));
    return new Response(bytes, { headers: { "Content-Type": "video/webm", "Content-Length": String(size), "X-UGC-Duration": String(duration), "X-UGC-Audio-Peak": String(peak), "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[UGC_LOCAL_CAPTURE_NORMALIZE]", e instanceof Error ? e.name : "error");
    return error("La normalisation locale a échoué. Vérifiez FFmpeg et la capture.", 422);
  } finally {
    try { if (dir) await rm(dir, { recursive: true, force: true }); }
    finally { busy = false; }
  }
}
