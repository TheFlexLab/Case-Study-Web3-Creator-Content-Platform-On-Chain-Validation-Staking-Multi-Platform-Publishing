import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ demo: true, creator_nickname: "portfolio_demo" });
    }

    // Get TikTok access token from database
    const tokenRecord = await prisma.socialMediaTokens.findFirst({
      where: { platform: "TIKTOK" },
      orderBy: { updatedAt: "desc" },
    });

    const accessToken = tokenRecord?.accessToken;
    if (!accessToken) {
      return NextResponse.json(
        { error: "TikTok access token not found" },
        { status: 401 }
      );
    }

    // Fetch creator info from TikTok API
    const response = await fetch(
      "https://open.tiktokapis.com/v2/post/publish/creator_info/query/",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok || result.error?.code !== "ok") {
      return NextResponse.json(
        {
          error: "Failed to fetch creator info",
          details: result.error?.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(result.data);
  } catch (error) {
    console.error("Error fetching creator info:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
