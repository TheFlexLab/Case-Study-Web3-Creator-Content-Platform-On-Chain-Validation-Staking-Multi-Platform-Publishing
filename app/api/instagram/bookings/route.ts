import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isPortfolioDemo } from "@/db"

export async function GET(req:NextRequest, res:NextResponse) {
    if (isPortfolioDemo()) {
      return NextResponse.json([])
    }

    const { searchParams } = new URL(req.url)
    const walletAddress  = searchParams.get("walletAddress")
    console.log(walletAddress,"walletAddress")
    if(!walletAddress){
      console.log("Wallet address is required")
        return NextResponse.json(
            {
                error: "Wallet address is required",
            },
            { status: 400 },
        )
    }
  try {
    const instagramContents = await (prisma as any).instagramContent.findMany({
        where:{
          AND:[
            {
              walletAddress: {
                equals: walletAddress,
                mode: 'insensitive'
              }
            },
            {
              instagramUrl:{
                not: null
              }
            }
          ]
        },
      orderBy: { createdAt: "desc" },
    })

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