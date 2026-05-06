// /app/api/instagram/auth/route.ts
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { isPortfolioDemo } from "@/db";

const INSTAGRAM_CLIENT_ID = process.env.INSTAGRAM_APP_ID!;
const INSTAGRAM_REDIRECT_URI = process.env.INSTAGRAM_REDIRECT_URI!;
const INSTAGRAM_SCOPE = "pages_show_list,instagram_basic,instagram_content_publish";

export async function GET() {
  if (isPortfolioDemo()) {
    const base =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3000";
    return NextResponse.json({
      authUrl: `${base.replace(/\/$/, "")}/admin/dashboard/instagram?portfolio_oauth=demo`,
    });
  }

  const csrfState = randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    client_id: INSTAGRAM_CLIENT_ID,
    redirect_uri: INSTAGRAM_REDIRECT_URI,
    response_type: "code",
    scope: INSTAGRAM_SCOPE,
    state: csrfState,
  });

  const authUrl = `https://www.facebook.com/v23.0/dialog/oauth?${params.toString()}`;
  const response = NextResponse.json({ authUrl });

  response.cookies.set("csrfState", csrfState, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 3600,
  });

  return response;
}
