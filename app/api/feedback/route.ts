import { NextResponse } from "next/server";

type Body = {
  name?: string;
  email?: string;
  role?: string;
  rating?: number;
  subject?: string;
  message?: string;
  consent?: boolean;
};

const memory: Record<string, { count: number; ts: number }> = {};

function tooMany(ip: string) {
  const now = Date.now();
  const windowMs = 60_000;
  const max = 10;

  const item = memory[ip] || { count: 0, ts: now };

  if (now - item.ts > windowMs) {
    memory[ip] = { count: 1, ts: now };
    return false;
  }

  item.count += 1;
  memory[ip] = item;
  return item.count > max;
}

async function sendEmailIfConfigured(
  payload: Required<Pick<Body, "email" | "message">> & Body
) {
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    return { sent: false, reason: "NO_RESEND_API_KEY" };
  }

  const subject = payload.subject?.trim()
    ? `UGC Growth Feedback — ${payload.subject.trim()}`
    : `UGC Growth Feedback — ${
        payload.rating ? `${payload.rating}/5` : "nouveau"
      }`;

  const text = [
    "Nouveau feedback UGC Growth",
    "--------------------------",
    `Email: ${payload.email}`,
    `Nom: ${payload.name || "-"}`,
    `Rôle: ${payload.role || "-"}`,
    `Note: ${payload.rating || "-"}/5`,
    `Consentement: ${payload.consent ? "Oui" : "Non"}`,
    "",
    "Message :",
    payload.message || "",
  ].join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "UGC Growth <feedback@ugcgrowth.io>",
      to: ["feedbackugc@outlook.com"],
      reply_to: payload.email,
      subject,
      text,
    }),
  });

  if (!res.ok) {
    console.warn("Feedback delivery failed", res.status);
    return { sent: false, reason: "DELIVERY_FAILED" };
  }

  return { sent: true };
}

export async function POST(req: Request) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (tooMany(ip)) {
      return NextResponse.json(
        { ok: false, error: "Too many requests" },
        { status: 429 }
      );
    }

    const raw = await req.json();
    if (!raw || typeof raw !== "object") return NextResponse.json({ok:false,error:"Demande invalide"}, {status:400});
    const body: Body = {
      email: typeof raw.email === "string" ? raw.email.trim() : "",
      name: typeof raw.name === "string" ? raw.name.trim().slice(0,120) : "",
      message: typeof raw.message === "string" ? raw.message.trim() : "",
      subject: typeof raw.subject === "string" ? raw.subject.replace(/[\r\n]/g, " ").trim().slice(0,150) : "",
      role: typeof raw.role === "string" ? raw.role.slice(0,120) : "",
      rating: (typeof raw.rating === "string" || typeof raw.rating === "number") && /^[1-5]$/.test(String(raw.rating)) ? Number(raw.rating) : undefined,
      consent: raw.consent === true,
    };
    if (!body.email || !body.message || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || body.message.length > 10000) {
      return NextResponse.json(
        { ok: false, error: "Email et message requis" },
        { status: 400 }
      );
    }

    if (body.message.trim().length < 10) {
      return NextResponse.json(
        { ok: false, error: "Le message doit contenir au moins 10 caractères" },
        { status: 400 }
      );
    }

    const emailResult = await sendEmailIfConfigured({
      ...body,
      email: body.email,
      message: body.message,
    });

    if (!emailResult.sent) return NextResponse.json({ok:false,error:"Envoi temporairement indisponible. Réessayez."}, {status:503});
    return NextResponse.json({ok:true});
  } catch (error: any) {
    return NextResponse.json(
      {
        ok: false,
        error: "Envoi temporairement indisponible.",
      },
      { status: 500 }
    );
  }
}
