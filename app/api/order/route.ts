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

  // Require auth
  const tok = getSessionCookie(req);
  if (!tok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { verifyToken } = await import("@/app/lib/auth");
  const payload = await verifyToken(AUTH_SESSION_SECRET, tok);
  if (!payload || payload.typ !== "session") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await req.json().catch(() => null);
  const bodyObj = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;

  const hktvmall_url = bodyObj ? bodyObj["hktvmall_url"] : undefined;
  const quantity = bodyObj ? bodyObj["quantity"] : undefined;
  const pack_size = bodyObj ? bodyObj["pack_size"] : undefined;
  const product_name = bodyObj ? bodyObj["product_name"] : undefined;
  const variant = bodyObj ? bodyObj["variant"] : undefined;
  const notes = bodyObj ? bodyObj["notes"] : undefined;

  if (typeof hktvmall_url !== "string" || !hktvmall_url.trim()) {
    return NextResponse.json({ error: "Missing hktvmall_url" }, { status: 400 });
  }
  if (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json({ error: "Missing quantity" }, { status: 400 });
  }

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 35_000);

  // Forward idempotency key if provided by the client.
  const idemKey = req.headers.get("idempotency-key") || "";

  const upstream = await fetch(`${MAC_API_BASE_URL.replace(/\/+$/, "")}/order`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${MAC_API_TOKEN}`,
      ...(idemKey ? { "idempotency-key": idemKey } : {}),
    },
    body: JSON.stringify({
      hktvmall_url,
      quantity,
      pack_size: typeof pack_size === "string" ? pack_size : "",
      product_name: typeof product_name === "string" ? product_name : "",
      variant: typeof variant === "string" ? variant : "",
      notes: typeof notes === "string" ? notes : "",
      requester: payload.email,
      channel: "web",
    }),
    signal: ctrl.signal,
  }).finally(() => clearTimeout(t));

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") || "application/json",
      "cache-control": "no-store",
    },
  });
}
