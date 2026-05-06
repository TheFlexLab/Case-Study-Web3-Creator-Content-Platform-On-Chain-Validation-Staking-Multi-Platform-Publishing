import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isPortfolioDemo } from "@/db"

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json([])
    }

    const instagramContents = await (prisma as any).instagramContent.findMany({
      orderBy: { createdAt: "desc" },
    })

    console.log(`Fetched ${instagramContents.length} Instagram contents`)
    return NextResponse.json(instagramContents)
  } catch (error) {
    console.error("Error fetching Instagram content:", error)

    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: "Failed to fetch Instagram content",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        error: "Failed to fetch Instagram content",
      },
      { status: 500 },
    )
  }
}
