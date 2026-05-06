import { NextResponse } from "next/server";
import { db, isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json([]);
    }

    const bookings = await db.streamingSlotBooking.findMany({
      where: { status: "STREAMING" },
      select: {
        id: true,
        title: true,
        description: true,
        walletAddress: true,
        youtubeUrl: true,
        createdAt: true,
        streamKey: true,
        status: true,
      },
    });

    return NextResponse.json(bookings);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to fetch streaming bookings" },
      { status: 500 }
    );
  }
}
