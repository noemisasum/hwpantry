import { NextResponse } from "next/server";
import { verifyToken } from "@/app/lib/auth";

export const runtime = "edge";

export async function GET(req: Request) {
  const AUTH_SESSION_SECRET = process.env.AUTH_SESSION_SECRET;
  if (!AUTH_SESSION_SECRET) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const url = new URL(req.url);
  const token = url.searchParams.get("token") || "";
  if (!token) {
    return NextResponse.redirect(new URL("/", url.origin));
  }

  const payload = await verifyToken(AUTH_SESSION_SECRET, token);
  if (!payload || payload.typ !== "magic") {
    return NextResponse.redirect(new URL("/?auth=invalid", url.origin));
  }

  // 2-week session
  const now = Math.floor(Date.now() / 1000);
  const exp = now + 14 * 24 * 60 * 60;
  const sessionToken = await (async () => {
    const { signToken } = await import("@/app/lib/auth");
    return signToken(AUTH_SESSION_SECRET, { typ: "session", email: payload.email, exp });
  })();

  const resp = NextResponse.redirect(new URL("/", url.origin));
  resp.cookies.set({
    name: "hp_session",
    value: sessionToken,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 14 * 24 * 60 * 60,
  });
  return resp;
}
