import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { isPortfolioDemo } from "@/db";

const TIKTOK_CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY!;
const TIKTOK_REDIRECT_URI = process.env.TIKTOK_REDIRECT_URI!;

// Generate a random state token for CSRF protection
function generateStateToken() {
  return randomBytes(16).toString("hex");
}

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      const base =
        process.env.FRONTEND_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:3000";
      return NextResponse.json({
        authUrl: `${base.replace(/\/$/, "")}/admin/dashboard/tiktok?portfolio_oauth=demo`,
      });
    }

    // Generate CSRF state token
    const csrfState = generateStateToken();

    // Build authorization URL with required parameters
    const params = new URLSearchParams({
      client_key: TIKTOK_CLIENT_KEY,
      response_type: "code",
      // scope: "user.info.basic,video.publish,video.upload",
      scope: "video.publish,video.upload",
      redirect_uri: TIKTOK_REDIRECT_URI,
      state: csrfState,
      disable_auto_auth: "0", // Enable auto auth for better UX
    });

    // Create response with auth URL
    const response = NextResponse.json({
      authUrl: `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`,
    });

    // Set CSRF state cookie
    response.cookies.set("csrfState", csrfState, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60, // 1 hour
    });

    return response;
  } catch (error) {
    console.error("TikTok Auth Error:", error);
    return NextResponse.json(
      { error: "Failed to generate auth URL" },
      { status: 500 }
    );
  }
}
