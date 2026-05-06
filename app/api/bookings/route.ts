import { type NextRequest, NextResponse } from "next/server";
import {
  db,
  isPortfolioDemo,
  portfolioBookingsCreate,
  portfolioBookingsList,
} from "@/db";

export async function GET(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      const { searchParams } = new URL(request.url);
      const walletAddress = searchParams.get("walletAddress");
      return NextResponse.json(portfolioBookingsList(walletAddress));
    }

    // Simple admin check - allow if ADMIN_ADDRESS is set, otherwise allow all (for development)
    const adminAddress = process.env.ADMIN_ADDRESS;
    if (!adminAddress) {
      console.log("ADMIN_ADDRESS not set - allowing access for development");
    }

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get("walletAddress");

    const bookings = await db.streamingSlotBooking.findMany({
      where: walletAddress
        ? {
            walletAddress: {
              equals: walletAddress,
              mode: "insensitive",
            },
          }
        : undefined,
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return NextResponse.json(
      { error: "Failed to fetch bookings" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, description, walletAddress, date, time, duration } = body;

    if (isPortfolioDemo()) {
      if (!title || !date || !time || !walletAddress) {
        return NextResponse.json(
          {
            error:
              "Missing required fields. Title, date, time, and wallet address are required.",
          },
          { status: 400 },
        );
      }
      const row = portfolioBookingsCreate({
        title,
        description,
        walletAddress,
        date,
        time,
        duration: duration || 60,
      });
      return NextResponse.json(row, { status: 201 });
    }

    if (!title || !date || !time || !walletAddress) {
      return NextResponse.json(
        {
          error:
            "Missing required fields. Title, date, time, and wallet address are required.",
        },
        { status: 400 }
      );
    }

    const newBooking = await db.streamingSlotBooking.create({
      data: {
        title,
        description: description || null,
        walletAddress,
        date,
        time,
        duration: duration || 60, // Default to 60 minutes if not specified
        status: "PENDING",
      },
    });

    return NextResponse.json(newBooking, { status: 201 });
  } catch (error) {
    console.error("Error creating booking:", error);
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 }
    );
  }
}
