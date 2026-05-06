import { type NextRequest, NextResponse } from "next/server";
import { db, isPortfolioDemo } from "@/db";

// GET /api/user-search?query=username or wallet
export async function GET(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query");

    console.log("User search API called with query:", query);

    if (!query || query.length < 1) {
      return NextResponse.json([]);
    }

    // Search for users by username or wallet address
    const users = await db.userProfile.findMany({
      where: {
        OR: [
          {
            username: {
              contains: query,
              mode: "insensitive",
            },
          },
          {
            walletAddress: {
              contains: query,
              mode: "insensitive",
            },
          },
        ],
      },
      select: {
        walletAddress: true,
        username: true,
      },
      take: 10, // Limit to 10 results
    });

    console.log("Found users:", users.length);
    return NextResponse.json(users);
  } catch (error) {
    console.error("Error searching users:", error);
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 }
    );
  }
}
