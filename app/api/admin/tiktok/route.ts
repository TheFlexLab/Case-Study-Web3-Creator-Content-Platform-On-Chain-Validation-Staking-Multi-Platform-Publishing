import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isPortfolioDemo } from "@/db"

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json([])
    }

    const tiktokContents = await (prisma as any).tikTokContent.findMany({
      orderBy: { createdAt: "desc" },
    })

    console.log(`Fetched ${tiktokContents.length} TikTok contents`)
    return NextResponse.json(tiktokContents)
  } catch (error) {
    console.error("Error fetching TikTok content:", error)

    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: "Failed to fetch TikTok content",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        error: "Failed to fetch TikTok content",
      },
      { status: 500 },
    )
  }
}
