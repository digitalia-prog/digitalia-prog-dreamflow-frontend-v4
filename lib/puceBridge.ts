import "server-only";
import { timingSafeEqual } from "node:crypto";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

// Dedicated server-to-server credential, deliberately independent of the worker key,
// Supabase login, and beta tester credit counters. Never NEXT_PUBLIC.
export function authorizePuce(provided: string): boolean {
  const expected = process.env.PUCE_BRIDGE_TOKEN || "";
  if (expected.length < 64 || provided.length > 256) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function readPuceBody(req: Request): Promise<unknown> {
  const reader = req.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 4096) throw new Error("Body too large");
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally { await reader.cancel().catch(() => undefined); }
}

export function puceVideoBody(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.url !== "string" || v.url.length > 600) return null;
  let u: URL;
  try { u = new URL(v.url); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || u.port || u.hash) return null;
  let url = "", platform = "";
  if (["www.youtube.com","youtube.com","m.youtube.com","youtu.be"].includes(u.hostname)) {
    const id = u.hostname === "youtu.be" ? u.pathname.slice(1) : u.pathname === "/watch" ? u.searchParams.get("v") || "" : /^\/shorts\/([A-Za-z0-9_-]{11})\/?$/.exec(u.pathname)?.[1] || "";
    if (/^[A-Za-z0-9_-]{11}$/.test(id)) { url = "https://www.youtube.com/watch?v=" + id; platform = "youtube"; }
  } else if (["www.instagram.com","instagram.com","m.instagram.com"].includes(u.hostname) && /^\/(?:reel|reels|p|tv)\/[A-Za-z0-9_-]{5,40}\/?$/.test(u.pathname)) {
    url = "https://www.instagram.com" + u.pathname.replace(/^\/reels\//,"/reel/"); platform = "instagram";
  } else if (["www.tiktok.com","tiktok.com","m.tiktok.com"].includes(u.hostname) && /^\/@[A-Za-z0-9._-]{1,48}\/video\/[0-9]{10,30}\/?$/.test(u.pathname)) {
    url = "https://www.tiktok.com" + u.pathname; platform = "tiktok";
  }
  // Meta library page and LinkedIn do not supply a verified video to this route.
  // Never allow arbitrary CDN URLs, images, user-supplied transcripts or injected metadata.
  if (!url) return null;
  const language = typeof v.language === "string" && /^[\p{L}\p{M} .()_-]{1,40}$/u.test(v.language) ? v.language : "French";
  return { url, sourceUrl:url, sourcePlatform:platform, platform, creativeType:"video", language };
}

export async function enforcePuceDailyQuota() {
  try {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) throw new Error("Missing Redis");
    const db = new Redis({url:process.env.UPSTASH_REDIS_REST_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN});
    const configured = Number(process.env.PUCE_BRIDGE_DAILY_LIMIT || "6");
    const limit = Number.isFinite(configured) ? Math.min(20,Math.max(1,Math.floor(configured))) : 6;
    const key = "puce:analysis:daily:" + new Date().toISOString().slice(0,10);
    const count = await db.incr(key);
    if (count === 1) await db.expire(key, 172800);
    if (count > limit) return NextResponse.json({error:"Plafond quotidien Puce atteint."},{status:429});
    return null;
  } catch {
    return NextResponse.json({error:"Quota Puce indisponible."},{status:503});
  }
}
