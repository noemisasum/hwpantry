export const onRequestPost: PagesFunction = async (context) => {
  const { request, env } = context;

  const MAC_API_BASE_URL = (env as any).MAC_API_BASE_URL as string | undefined;
  const MAC_API_TOKEN = (env as any).MAC_API_TOKEN as string | undefined;

  if (!MAC_API_BASE_URL || !MAC_API_TOKEN) {
    return new Response(
      JSON.stringify({ error: "Server not configured" }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  }

  const body = await request.json().catch(() => null) as any;
  const message = body?.message;
  if (typeof message !== "string" || !message.trim()) {
    return new Response(
      JSON.stringify({ error: "Missing message" }),
      { status: 400, headers: { "content-type": "application/json" } }
    );
  }

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25_000);

  try {
    const upstream = await fetch(`${MAC_API_BASE_URL.replace(/\/+$/, "")}/search`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${MAC_API_TOKEN}`,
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
  } catch (e: any) {
    return new Response(
      JSON.stringify({ error: "Upstream error", detail: String(e?.message || e) }),
      { status: 502, headers: { "content-type": "application/json" } }
    );
  } finally {
    clearTimeout(t);
  }
};
