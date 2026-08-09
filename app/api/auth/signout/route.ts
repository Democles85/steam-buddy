import { NextResponse } from "next/server";

import { signOut } from "@/lib/auth";
import { getEnv } from "@/lib/env";

export async function POST() {
  await signOut();
  const { APP_URL } = getEnv();
  return NextResponse.redirect(`${APP_URL}/`, { status: 303 });
}

export async function GET() {
  await signOut();
  const { APP_URL } = getEnv();
  return NextResponse.redirect(`${APP_URL}/`);
}
