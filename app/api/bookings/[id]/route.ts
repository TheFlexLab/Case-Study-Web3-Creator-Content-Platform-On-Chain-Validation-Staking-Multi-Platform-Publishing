import { type NextRequest, NextResponse } from "next/server";
import {
  db,
  isPortfolioDemo,
  type PortfolioDemoBooking,
  portfolioBookingsDelete,
  portfolioBookingsGet,
  portfolioBookingsUpdate,
} from "@/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();
    const { status, isPostedOnXValid } = body;
    const { id } = await params;

    if (
      !status ||
      !["PENDING", "APPROVED", "REJECTED", "COMPLETED", "CANCELLED"].includes(
        status
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid status. Must be one of: PENDING, APPROVED, REJECTED, COMPLETED, CANCELLED",
        },
        { status: 400 }
      );
    }

    const updatedBooking = await db.streamingSlotBooking.update({
      where: { id },
      data: {
        status: status as
          | "PENDING"
          | "APPROVED"
          | "REJECTED"
          | "COMPLETED"
          | "CANCELLED",
        isPostedOnXValid,
      },
    });

    return NextResponse.json(updatedBooking);
  } catch (error) {
    if ((error as any).code === "P2025") {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    console.error("Error updating booking:", error);
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const booking = await db.streamingSlotBooking.findUnique({
      where: { id },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json(booking);
  } catch (error) {
    console.error("Error fetching booking:", error);
    return NextResponse.json(
      { error: "Failed to fetch booking" },
      { status: 500 }
    );
  }
}

// Add DELETE endpoint for cancelling bookings
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (isPortfolioDemo()) {
      const existing = portfolioBookingsGet(id);
      if (!existing) {
        return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      }
      portfolioBookingsDelete(id);
      return NextResponse.json(existing);
    }

    const deletedBooking = await db.streamingSlotBooking.delete({
      where: { id },
    });

    return NextResponse.json(deletedBooking);
  } catch (error) {
    if ((error as any).code === "P2025") {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    console.error("Error deleting booking:", error);
    return NextResponse.json(
      { error: "Failed to delete booking" },
      { status: 500 }
    );
  }
}
