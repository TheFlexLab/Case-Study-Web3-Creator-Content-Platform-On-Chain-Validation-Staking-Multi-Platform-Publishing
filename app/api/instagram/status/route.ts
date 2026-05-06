import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ connected: false });
    }

    // Check if there are any Instagram tokens stored in the database
    // This is a simple way to check if Instagram is connected
    const instagramTokens = await prisma.socialMediaTokens.findFirst({
      where: { platform: "INSTAGRAM" },
      orderBy: { createdAt: "desc" },
    });

    if (instagramTokens) {
      return NextResponse.json({
        connected: true,
        expiresAt: instagramTokens.expiresAt,
        createdAt: instagramTokens.createdAt,
      });
    }

    return NextResponse.json({
      connected: false,
    });
  } catch (error) {
    console.error("Error checking Instagram status:", error);
    return NextResponse.json(
      { error: "Failed to check Instagram status" },
      { status: 500 }
    );
  }
}
