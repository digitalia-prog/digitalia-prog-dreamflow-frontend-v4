import { enforceBetaQuota } from "@/lib/betaQuotaGuard";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const sessionClient = await createSessionClient();
    const { data: { user: authenticatedUser }, error: sessionError } = await sessionClient.auth.getUser();
    if (sessionError || !authenticatedUser) {
      return NextResponse.json({ error: "Session requise. Reconnectez-vous." }, { status: 401 });
    }

    const quotaDenied = await enforceBetaQuota(`beta:generate-script:user:${authenticatedUser.id}`, 4);
    if (quotaDenied) return quotaDenied;

    const body = await req.json();

    const prompt = `
Tu es un expert TikTok Ads.

À partir de cette analyse, génère un script UGC prêt à tourner.

Analyse:
${JSON.stringify(body.analysis)}

Donne :
- Hook
- Script complet
- CTA
`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();

    return NextResponse.json({
      script: data.choices[0].message.content,
    });

  } catch (error) {
    return NextResponse.json(
      { error: "Erreur génération script" },
      { status: 500 }
    );
  }
}
