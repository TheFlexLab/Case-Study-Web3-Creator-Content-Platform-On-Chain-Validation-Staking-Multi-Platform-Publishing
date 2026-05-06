import { NextRequest, NextResponse } from "next/server";
import { saveTikTokTokens } from "@/lib/tiktok-tokens";
import { isPortfolioDemo } from "@/db";

const TIKTOK_CLIENT_KEY = process.env.TIKTOK_CLIENT_KEY!;
const TIKTOK_CLIENT_SECRET = process.env.TIKTOK_CLIENT_SECRET!;
const TIKTOK_REDIRECT_URI = process.env.TIKTOK_REDIRECT_URI!;

// Helper function to create absolute URLs
function getAbsoluteUrl(req: NextRequest, path: string) {
  // Try to get stored origin from cookie first
  const storedOrigin = req.cookies.get("oauthOrigin")?.value;
  if (storedOrigin) {
    return `${storedOrigin}${path}`;
  }
  // Fallback to request URL
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}${path}`;
}

export async function GET(req: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      const base =
        process.env.FRONTEND_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        new URL(req.url).origin;
      return NextResponse.redirect(
        `${String(base).replace(/\/$/, "")}/admin/dashboard/tiktok?portfolio_oauth=callback_skipped`,
      );
    }

    const searchParams = new URL(req.url).searchParams;
    const code = searchParams.get("code");
    const error = searchParams.get("error");
    const state = searchParams.get("state");

    // Get stored CSRF state from cookie
    const storedState = req.cookies.get("csrfState")?.value;

    // Helper to create error redirect with cookie cleanup
    const createErrorRedirect = (errorType: string) => {
      const errorResponse = NextResponse.redirect(
        getAbsoluteUrl(req, `/admin/dashboard/tiktok?error=${errorType}`)
      );
      errorResponse.cookies.delete("oauthOrigin");
      return errorResponse;
    };

    // Verify CSRF state
    if (!state || !storedState || state !== storedState) {
      console.error("CSRF state verification failed", {
        receivedState: state,
        hasStoredState: !!storedState,
        matches: state === storedState,
      });
      return createErrorRedirect("invalid_state");
    }

    if (error) {
      console.error("TikTok OAuth Error:", error);
      return createErrorRedirect("auth_failed");
    }

    if (!code) {
      return createErrorRedirect("no_code");
    }

    // Exchange code for access token using v2 endpoint
    const tokenResponse = await fetch(
      "https://open.tiktokapis.com/v2/oauth/token/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Cache-Control": "no-cache",
        },
        body: new URLSearchParams({
          client_key: TIKTOK_CLIENT_KEY,
          client_secret: TIKTOK_CLIENT_SECRET,
          code: code,
          grant_type: "authorization_code",
          redirect_uri: TIKTOK_REDIRECT_URI,
        }).toString(),
      }
    );

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Token exchange failed:", {
        status: tokenResponse.status,
        statusText: tokenResponse.statusText,
        error: errorText,
      });
      return createErrorRedirect("token_exchange_failed");
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      console.error("Failed to get access token:", tokenData);
      return createErrorRedirect("token_failed");
    }

    // Compute expiry from expires_in (seconds); TikTok user tokens are 24h
    const expiresAt =
      typeof tokenData.expires_in === "number" && tokenData.expires_in > 0
        ? new Date(Date.now() + tokenData.expires_in * 1000)
        : null;

    // Save tokens to database
    try {
      await saveTikTokTokens(
        tokenData.access_token,
        tokenData.open_id,
        tokenData.refresh_token,
        expiresAt
      );
      console.log("Successfully saved tokens to database");
    } catch (dbError) {
      console.error("Failed to save tokens to database:", dbError);
      return createErrorRedirect("token_save_failed");
    }

    // Create response with success redirect
    const response = NextResponse.redirect(
      getAbsoluteUrl(req, "/admin/dashboard/tiktok?success=true")
    );

    // Clear the CSRF state cookie and oauth origin cookie
    response.cookies.delete("csrfState");
    response.cookies.delete("oauthOrigin");

    return response;
  } catch (error) {
    console.error("TikTok Callback Error:", {
      message: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      error,
    });
    const errorResponse = NextResponse.redirect(
      getAbsoluteUrl(req, "/admin/dashboard/tiktok?error=server_error")
    );
    // Clear oauth origin cookie on error too
    errorResponse.cookies.delete("oauthOrigin");
    return errorResponse;
  }
}
