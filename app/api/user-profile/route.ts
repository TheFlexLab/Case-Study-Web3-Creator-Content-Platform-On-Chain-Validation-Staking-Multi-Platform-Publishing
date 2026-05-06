import { type NextRequest, NextResponse } from "next/server";
import { db, isPortfolioDemo } from "@/db";

// GET /api/user-profile?walletAddress=0x...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get("walletAddress");

    if (isPortfolioDemo() && walletAddress) {
      return NextResponse.json({
        id: "portfolio-profile",
        walletAddress,
        username: "portfolio_demo_user",
        email: null,
        bio: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    if (!walletAddress) {
      return NextResponse.json(
        { error: "Wallet address is required" },
        { status: 400 }
      );
    }

    const profile = await db.userProfile.findUnique({
      where: {
        walletAddress: walletAddress,
      },
    });

    if (!profile) {
      return NextResponse.json(
        { message: "Profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch user profile" },
      { status: 500 }
    );
  }
}

// POST /api/user-profile - Create or update user profile
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { walletAddress, username, email, bio } = body;

    if (isPortfolioDemo() && walletAddress) {
      return NextResponse.json({
        id: "portfolio-profile",
        walletAddress,
        username: username ?? "portfolio_demo_user",
        email: email ?? null,
        bio: bio ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    if (!walletAddress) {
      return NextResponse.json(
        { error: "Wallet address is required" },
        { status: 400 }
      );
    }

    // Check if profile already exists
    const existingProfile = await db.userProfile.findUnique({
      where: {
        walletAddress: walletAddress,
      },
    });

    let profile;

    if (existingProfile) {
      // Update existing profile
      profile = await db.userProfile.update({
        where: {
          walletAddress: walletAddress,
        },
        data: {
          username: username || null,
          email: email || null,
          bio: bio || null,
        },
      });
    } else {
      // Create new profile
      profile = await db.userProfile.create({
        data: {
          walletAddress,
          username: username || null,
          email: email || null,
          bio: bio || null,
        },
      });
    }

    return NextResponse.json(profile, { status: existingProfile ? 200 : 201 });
  } catch (error) {
    console.error("Error saving user profile:", error);
    return NextResponse.json(
      { error: "Failed to save user profile" },
      { status: 500 }
    );
  }
}

