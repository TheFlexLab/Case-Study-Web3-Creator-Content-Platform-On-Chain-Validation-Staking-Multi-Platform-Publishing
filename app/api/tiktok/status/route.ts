import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ connected: false });
    }

    // Check if there are any TikTok tokens stored in the database
    // This is a simple way to check if TikTok is connected
    const tiktokTokens = await prisma.socialMediaTokens.findFirst({
      where: { platform: "TIKTOK" },
      orderBy: { createdAt: "desc" },
    });

    if (tiktokTokens) {
      return NextResponse.json({
        connected: true,
        expiresAt: tiktokTokens.expiresAt,
        createdAt: tiktokTokens.createdAt,
      });
    }

    return NextResponse.json({
      connected: false,
    });
  } catch (error) {
    console.error("Error checking TikTok status:", error);
    return NextResponse.json(
      { error: "Failed to check TikTok status" },
      { status: 500 }
    );
  }
}
