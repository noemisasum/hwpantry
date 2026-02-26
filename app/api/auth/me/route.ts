import { NextResponse } from "next/server";
import { verifyToken } from "@/app/lib/auth";

export const runtime = "edge";

export async function GET(req: Request) {
  const AUTH_SESSION_SECRET = process.env.AUTH_SESSION_SECRET;
  if (!AUTH_SESSION_SECRET) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const cookie = req.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)hp_session=([^;]+)/);
  const tok = m ? decodeURIComponent(m[1]) : "";
  if (!tok) return NextResponse.json({ authed: false });

  const payload = await verifyToken(AUTH_SESSION_SECRET, tok);
  if (!payload || payload.typ !== "session") return NextResponse.json({ authed: false });

  return NextResponse.json({ authed: true, email: payload.email });
}
