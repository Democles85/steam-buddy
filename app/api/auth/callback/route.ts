import { NextResponse } from "next/server";

import { completeSteamLogin } from "@/lib/auth";
import { getEnv } from "@/lib/env";

export async function GET(request: Request) {
  const { APP_URL } = getEnv();
  try {
    const url = new URL(request.url);
    await completeSteamLogin(url.searchParams);
    return NextResponse.redirect(`${APP_URL}/dashboard`);
  } catch {
    return NextResponse.redirect(`${APP_URL}/?authError=1`);
  }
}
