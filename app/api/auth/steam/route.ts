import { NextResponse } from "next/server";

import { buildSteamLoginUrl } from "@/lib/auth";
import { getEnv } from "@/lib/env";

export async function GET() {
  const { APP_URL } = getEnv();
  const returnTo = `${APP_URL}/api/auth/callback`;
  return NextResponse.redirect(buildSteamLoginUrl(returnTo));
}
