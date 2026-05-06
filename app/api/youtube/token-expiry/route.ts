import { getYoutubeTokens } from "@/lib/youtube-tokens";
import { NextResponse } from "next/server";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  if (isPortfolioDemo()) {
    return NextResponse.json({ expiresAt: null });
  }
  const token = await getYoutubeTokens();
  return NextResponse.json({
    expiresAt: token?.expiresAt,
  });
}

