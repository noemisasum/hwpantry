import { NextResponse } from "next/server";

export const runtime = "edge";

export async function POST(req: Request) {
  const MAC_API_BASE_URL = process.env.MAC_API_BASE_URL;
  const MAC_API_TOKEN = process.env.MAC_API_TOKEN;

  if (!MAC_API_BASE_URL || !MAC_API_TOKEN) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const body: unknown = await req.json().catch(() => null);
  const bodyObj = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
  const message = bodyObj ? bodyObj["message"] : undefined;

  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "Missing message" }, { status: 400 });
  }

  const ctrl = new AbortController();
  // Search can take longer than normal chat (backend may run web search).
  const t = setTimeout(() => ctrl.abort(), 120_000);

  try {
    const upstream = await fetch(`${MAC_API_BASE_URL.replace(/\/+$/, "")}/search`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${MAC_API_TOKEN}`,
      },
      body: JSON.stringify({ message }),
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
