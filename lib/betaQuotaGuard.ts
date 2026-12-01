import { NextResponse } from "next/server";

// Fail closed: never spend provider credits when quota verification is unavailable.
export async function enforceBetaQuota(key: string, limit: number) {
  try {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      throw new Error("Quota storage not configured");
    }
    const { checkQuota } = await import("@/lib/security");
    if (!(await checkQuota(key, limit))) {
      return NextResponse.json({ error: "Quota bêta dépassé ou période bêta expirée." }, { status: 403 });
    }
    return null;
  } catch {
    console.error("[BETA_QUOTA_UNAVAILABLE]");
    return NextResponse.json({ error: "Vérification du quota temporairement indisponible. Réessayez plus tard." }, { status: 503 });
  }
}
