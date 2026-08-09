import { NextResponse } from "next/server";

import { getSteamLoginRedirectUrl } from "@/lib/auth";

export async function GET() {
  // Must be a full document navigation (plain <a>), not Next.js <Link>/RSC fetch.
  return NextResponse.redirect(getSteamLoginRedirectUrl());
}
