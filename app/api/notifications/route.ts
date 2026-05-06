import { type NextRequest, NextResponse } from "next/server";
import { db, isPortfolioDemo } from "@/db";

// GET /api/notifications?walletAddress=0x...
export async function GET(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json([]);
    }

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get("walletAddress");

    if (!walletAddress) {
      return NextResponse.json(
        { error: "Wallet address is required" },
        { status: 400 }
      );
    }

    const notifications = await db.notification.findMany({
      where: {
        recipientAddress: walletAddress.toLowerCase(),
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50, // Limit to 50 most recent notifications
    });

    return NextResponse.json(notifications);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

// POST /api/notifications - Create a notification
export async function POST(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json(
        { ok: true, message: "Portfolio demo — notification skipped" },
        { status: 201 },
      );
    }

    const body = await request.json();
    const {
      recipientAddress,
      senderAddress,
      senderUsername,
      type,
      message,
      contentId,
      contentHash,
    } = body;

    if (!recipientAddress || !senderAddress || !message) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const notification = await db.notification.create({
      data: {
        recipientAddress: recipientAddress.toLowerCase(),
        senderAddress: senderAddress.toLowerCase(),
        senderUsername: senderUsername || null,
        type: type || "TAG",
        message,
        contentId: contentId || null,
        contentHash: contentHash || null,
        read: false,
      },
    });

    return NextResponse.json(notification, { status: 201 });
  } catch (error) {
    console.error("Error creating notification:", error);
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 }
    );
  }
}

// PATCH /api/notifications - Mark notifications as read
export async function PATCH(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ success: true });
    }

    const body = await request.json();
    const { walletAddress, notificationIds } = body;

    if (!walletAddress) {
      return NextResponse.json(
        { error: "Wallet address is required" },
        { status: 400 }
      );
    }

    // If specific notification IDs provided, mark those as read
    // Otherwise mark all as read for this user
    if (notificationIds && Array.isArray(notificationIds)) {
      await db.notification.updateMany({
        where: {
          id: { in: notificationIds },
          recipientAddress: walletAddress.toLowerCase(),
        },
        data: {
          read: true,
        },
      });
    } else {
      await db.notification.updateMany({
        where: {
          recipientAddress: walletAddress.toLowerCase(),
          read: false,
        },
        data: {
          read: true,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking notifications as read:", error);
    return NextResponse.json(
      { error: "Failed to mark notifications as read" },
      { status: 500 }
    );
  }
}
