import { NextResponse } from "next/server";
import { isAllowedEmail, normalizeEmail, signToken } from "@/app/lib/auth";

export const runtime = "edge";

export async function POST(req: Request) {
  const AUTH_SESSION_SECRET = process.env.AUTH_SESSION_SECRET;
  // Backwards compat:
  // - AUTH_ALLOWED_DOMAIN: single domain (e.g. "mitrade.com")
  // - AUTH_ALLOWED_DOMAINS: comma-separated domains (e.g. "mitrade.com,tradingkey.com")
  const AUTH_ALLOWED_DOMAIN = process.env.AUTH_ALLOWED_DOMAINS || process.env.AUTH_ALLOWED_DOMAIN;
  const POSTMARK_SERVER_TOKEN = process.env.POSTMARK_SERVER_TOKEN;
  const POSTMARK_FROM_EMAIL = process.env.POSTMARK_FROM_EMAIL;

  if (!AUTH_SESSION_SECRET || !POSTMARK_SERVER_TOKEN || !POSTMARK_FROM_EMAIL) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const body: unknown = await req.json().catch(() => null);
  const obj = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
  const emailRaw = obj ? obj["email"] : undefined;
  const email = typeof emailRaw === "string" ? normalizeEmail(emailRaw) : "";

  // Always respond ok to avoid leaking whether an email is allowed.
  const okResp = NextResponse.json({ ok: true });

  if (!email || !isAllowedEmail(email, AUTH_ALLOWED_DOMAIN)) {
    return okResp;
  }

  // 15 min magic token
  const now = Math.floor(Date.now() / 1000);
  const exp = now + 15 * 60;
  const nonce = crypto.randomUUID();
  const token = await signToken(AUTH_SESSION_SECRET, { typ: "magic", email, exp, n: nonce });

  const origin = process.env.APP_ORIGIN || new URL(req.url).origin || "https://hwpantry.simeonng.com";
  const verifyUrl = `${origin.replace(/\/$/, "")}/api/auth/verify?token=${encodeURIComponent(token)}`;

  const subject = "Your HW Pantry sign-in link";
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.5;color:#111">
    <p>Hi,</p>
    <p>Click the button below to sign in to <strong>HW Pantry</strong>. This link expires in <strong>15 minutes</strong>.</p>
    <p>
      <a href="${verifyUrl}" style="display:inline-block;background:#f97316;color:#111;padding:10px 14px;border-radius:10px;text-decoration:none;font-weight:700">
        Sign in to HW Pantry
      </a>
    </p>
    <p style="color:#555;font-size:12px">Or copy/paste this URL: <br><span style="word-break:break-all">${verifyUrl}</span></p>
  </div>`;

  const r = await fetch("https://api.postmarkapp.com/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-postmark-server-token": POSTMARK_SERVER_TOKEN,
      accept: "application/json",
    },
    body: JSON.stringify({
      From: POSTMARK_FROM_EMAIL,
      To: email,
      Subject: subject,
      HtmlBody: html,
      MessageStream: process.env.POSTMARK_MESSAGE_STREAM || undefined,
    }),
  });

  // Do not leak errors to the client (but do allow debugging by status code).
  if (!r.ok) {
    return NextResponse.json({ ok: true, warn: "Email send failed" }, { status: 202 });
  }

  return okResp;
}
