import { NextResponse } from "next/server";

export const runtime = "edge";

export async function GET() {
  const MAC_API_BASE_URL = process.env.MAC_API_BASE_URL;
  const hasToken = Boolean(process.env.MAC_API_TOKEN);

  return NextResponse.json({
    ok: true,
    hasUpstream: Boolean(MAC_API_BASE_URL),
    hasToken,
  });
}
