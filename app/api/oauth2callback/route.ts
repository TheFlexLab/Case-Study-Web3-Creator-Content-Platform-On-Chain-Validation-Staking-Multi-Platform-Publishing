import { saveYoutubeTokens } from "@/lib/youtube-tokens";
import { google } from "googleapis";
import { NextRequest, NextResponse } from "next/server";
import { isPortfolioDemo } from "@/db";

const CLIENT_ID = process.env.CLIENT_ID!;
const CLIENT_SECRET = process.env.CLIENT_SECRET!;
const REDIRECT_URI = process.env.REDIRECT_URI!;

export async function GET(req: NextRequest) {
  if (isPortfolioDemo()) {
    const base =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      new URL(req.url).origin;
    return NextResponse.redirect(
      `${String(base).replace(/\/$/, "")}/admin/dashboard/youtube?portfolio_oauth=callback_skipped`,
    );
  }

  const url = new URL(req.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "No code provided" }, { status: 400 });
  }

  const oauth2Client = new google.auth.OAuth2(
    CLIENT_ID,
    CLIENT_SECRET,
    REDIRECT_URI
  );

  try {
    const { tokens } = await oauth2Client.getToken(code);

    if (tokens.access_token && tokens.refresh_token) {
      await saveYoutubeTokens(
        tokens.access_token,
        tokens.refresh_token,
        tokens.expiry_date!
      );
      return NextResponse.redirect(
        new URL(process.env.YOUTUBE_REDIRECT_PAGE_URL!, req.url)
      );
    } else {
      return NextResponse.json(
        { error: "Missing access or refresh token" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to exchange code" },
      { status: 500 }
    );
  }
}
