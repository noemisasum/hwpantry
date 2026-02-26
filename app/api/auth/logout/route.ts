import { NextResponse } from "next/server";

export const runtime = "edge";

export async function POST(_req: Request) {
  const resp = NextResponse.json({ ok: true });
  resp.cookies.set({
    name: "hp_session",
    value: "",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return resp;
}
