import { google } from "googleapis";
import { NextRequest, NextResponse } from "next/server";
import { getYoutubeTokens } from "@/lib/youtube-tokens";
import {
  db,
  isPortfolioDemo,
  portfolioBookingsGet,
  portfolioBookingsUpdate,
} from "@/db";

const CLIENT_ID = process.env.CLIENT_ID!;
const CLIENT_SECRET = process.env.CLIENT_SECRET!;
const REDIRECT_URI = process.env.REDIRECT_URI!;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const thumbnailFile = formData.get("thumbnail") as File | null;
    const bookingId = formData.get("bookingId") as string;
    const walletAddress = formData.get("walletAddress") as string;

    if (!bookingId || !walletAddress) {
      return NextResponse.json(
        { error: "Booking ID and wallet address are required" },
        { status: 400 }
      );
    }

    if (isPortfolioDemo()) {
      const demoBooking = portfolioBookingsGet(bookingId);
      if (!demoBooking) {
        return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      }
      if (demoBooking.walletAddress.toLowerCase() !== walletAddress.toLowerCase()) {
        return NextResponse.json(
          { error: "Unauthorized: Wallet address does not match booking" },
          { status: 403 },
        );
      }
      if (demoBooking.status !== "APPROVED") {
        return NextResponse.json(
          { error: "Booking must be approved before creating stream" },
          { status: 400 },
        );
      }
      const streamKey = `portfolio-demo-stream-${bookingId.slice(-8)}`;
      const youtubeUrl = `https://www.youtube.com/watch?v=portfolioDemo`;
      portfolioBookingsUpdate(bookingId, {
        streamKey,
        youtubeUrl,
        status: "STREAMING",
        isPostedOnXValid: true,
      });
      return NextResponse.json({
        streamKey,
        youtubeUrl,
        broadcastId: `portfolio-${bookingId}`,
      });
    }

    // Get the booking
    const booking = await db.streamingSlotBooking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.walletAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return NextResponse.json(
        { error: "Unauthorized: Wallet address does not match booking" },
        { status: 403 }
      );
    }

    if (booking.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Booking must be approved before creating stream" },
        { status: 400 }
      );
    }

    // Check time window
    const bookingDateTime = new Date(`${booking.date}T${booking.time}`);
    const now = new Date();
    const diffMins = (bookingDateTime.getTime() - now.getTime()) / (1000 * 60);

    if (diffMins < -10 || diffMins > 10) {
      return NextResponse.json(
        {
          error:
            "Stream key can only be generated within 10 minutes of the scheduled time",
        },
        { status: 400 }
      );
    }

    // Get YouTube tokens
    const tokens = await getYoutubeTokens();
    if (!tokens) {
      return NextResponse.json(
        { error: "YouTube tokens not found" },
        { status: 500 }
      );
    }

    const oauth2Client = new google.auth.OAuth2(
      CLIENT_ID,
      CLIENT_SECRET,
      REDIRECT_URI
    );
    oauth2Client.setCredentials({ refresh_token: tokens.refreshToken });

    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    // Create Live Broadcast
    const broadcastResponse = await youtube.liveBroadcasts.insert({
      part: ["snippet", "status", "contentDetails"],
      requestBody: {
        snippet: {
          title,
          description,
          scheduledStartTime: bookingDateTime.toISOString(),
        },
        status: { privacyStatus: "public" },
        contentDetails: { enableAutoStart: true, enableAutoStop: true },
      },
    });

    // Create Live Stream
    const streamRes = await youtube.liveStreams.insert({
      part: ["snippet", "cdn"],
      requestBody: {
        snippet: { title },
        cdn: {
          frameRate: "30fps",
          ingestionType: "rtmp",
          resolution: "720p",
        },
      },
    });

    // Bind Broadcast to Stream
    await youtube.liveBroadcasts.bind({
      id: broadcastResponse.data.id!,
      part: ["id", "snippet"],
      streamId: streamRes.data.id!,
    });

    // Upload Thumbnail
    if (thumbnailFile) {
      const arrayBuffer = await thumbnailFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      await youtube.thumbnails.set({
        videoId: broadcastResponse.data.id!,
        media: {
          body: buffer,
          mimeType: thumbnailFile.type,
        },
      });
    }

    // Build the real YouTube URL
    const broadcastId = broadcastResponse.data.id!;
    const youtubeUrl = `https://www.youtube.com/live/${broadcastId}`;

    // Save Stream Key + YouTube URL in DB
    await db.streamingSlotBooking.update({
      where: { id: bookingId },
      data: {
        streamKey: streamRes.data.cdn?.ingestionInfo?.streamName || null,
        youtubeUrl,
        status: "STREAMING",
        isPostedOnXValid: true, // Enable stream to appear in feed
      },
    });

    // Return to client
    return NextResponse.json({
      streamKey: streamRes.data.cdn?.ingestionInfo?.streamName,
      youtubeUrl,
      broadcastId,
    });
  } catch (err) {
    console.error("Error processing request:", err);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
