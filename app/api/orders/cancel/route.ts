import { NextResponse } from "next/server";

export const runtime = "edge";

function getSessionCookie(req: Request) {
  const cookie = req.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)hp_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export async function POST(req: Request) {
  const MAC_API_BASE_URL = process.env.MAC_API_BASE_URL;
  const MAC_API_TOKEN = process.env.MAC_API_TOKEN;
  const AUTH_SESSION_SECRET = process.env.AUTH_SESSION_SECRET;

  if (!MAC_API_BASE_URL || !MAC_API_TOKEN || !AUTH_SESSION_SECRET) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const tok = getSessionCookie(req);
  if (!tok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { verifyToken } = await import("@/app/lib/auth");
  const payload = await verifyToken(AUTH_SESSION_SECRET, tok);
  if (!payload || payload.typ !== "session") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await req.json().catch(() => null);
  const bodyObj = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
  const request_id = bodyObj ? bodyObj["request_id"] : undefined;
  const reason = bodyObj ? bodyObj["reason"] : undefined;

  if (typeof request_id !== "string" || !request_id.trim()) {
    return NextResponse.json({ error: "Missing request_id" }, { status: 400 });
  }

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 35_000);

  try {
    const upstream = await fetch(`${MAC_API_BASE_URL.replace(/\/+$/, "")}/cancel`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${MAC_API_TOKEN}`,
      },
      body: JSON.stringify({
        request_id,
        canceller: payload.email || "",
        reason: typeof reason === "string" ? reason : "",
      }),
      signal: ctrl.signal,
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
        "cache-control": "no-store",
      },
    });
  } catch (e: unknown) {
    const detail = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: "Upstream error", detail }, { status: 502 });
  } finally {
    clearTimeout(t);
  }
}
