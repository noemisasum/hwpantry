export type SignedTokenPayload = {
  typ: "magic" | "session";
  email: string;
  exp: number; // unix seconds
  n?: string; // nonce
};

function b64urlEncode(buf: ArrayBuffer | Uint8Array) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let str = "";
  for (const b of bytes) str += String.fromCharCode(b);
  const b64 = btoa(str);
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlEncodeStr(s: string) {
  return b64urlEncode(new TextEncoder().encode(s));
}

function b64urlDecodeToBytes(s: string) {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmacSign(secret: string, data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return b64urlEncode(sig);
}

export async function signToken(secret: string, payload: SignedTokenPayload) {
  const header = { alg: "HS256", typ: "JWT" };
  const h = b64urlEncodeStr(JSON.stringify(header));
  const p = b64urlEncodeStr(JSON.stringify(payload));
  const msg = `${h}.${p}`;
  const sig = await hmacSign(secret, msg);
  return `${msg}.${sig}`;
}

export async function verifyToken(secret: string, token: string): Promise<SignedTokenPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [h, p, sig] = parts;
    const msg = `${h}.${p}`;
    const expected = await hmacSign(secret, msg);
    if (sig !== expected) return null;
    const payloadBytes = b64urlDecodeToBytes(p);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SignedTokenPayload;
    if (!payload || typeof payload.exp !== "number" || typeof payload.email !== "string") return null;
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp <= now) return null;
    return payload;
  } catch {
    return null;
  }
}

export function normalizeEmail(s: string) {
  return (s || "").trim().toLowerCase();
}

export function isAllowedEmail(email: string, allowedDomains?: string) {
  if (!email.includes("@")) return false;
  if (!allowedDomains) return true;

  const dom = email.split("@", 2)[1]?.toLowerCase();
  if (!dom) return false;

  // Allow a single domain (e.g. "mitrade.com") or a comma-separated list
  // (e.g. "mitrade.com,tradingkey.com"). Whitespace is ignored.
  const allow = allowedDomains
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);

  return allow.includes(dom);
}
