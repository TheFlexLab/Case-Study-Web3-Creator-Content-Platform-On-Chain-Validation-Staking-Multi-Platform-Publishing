import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json([]);
    }

    // Ensure prisma is initialized
    if (!prisma) {
      console.error("Prisma client is not initialized");
      return NextResponse.json(
        {
          error: "Database connection failed",
          details: "Prisma client not initialized",
        },
        { status: 500 }
      );
    }

    // Fetch content - all content is stored in the Content model
    // TikTok/Instagram content is differentiated by upload status fields
    const [youtubeContents, allContent] = await Promise.all([
      prisma.streamingSlotBooking.findMany({
        where: { isPostedOnXValid: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.content.findMany({
        where: { status: "approved" },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // Transform content to unified format - each content appears only once
    // Use a Map to deduplicate by hash/id
    const contentMap = new Map<string, any>();

    // Process all Content model entries (each appears only once)
    allContent.forEach((content) => {
      // Use hash as unique identifier, fallback to id
      const uniqueKey = content.hash || content.id;

      // Determine platform based on upload status (prioritize TikTok > Instagram > general)
      let platform: "tiktok" | "instagram" | "content" = "content";
      if (
        content.tiktokUpload &&
        content.tiktokUpload !== "pending" &&
        content.tiktokUpload !== null
      ) {
        platform = "tiktok";
      } else if (
        content.instagramUpload &&
        content.instagramUpload !== "pending" &&
        content.instagramUpload !== null
      ) {
        platform = "instagram";
      }

      // Only add if not already in map (prevents duplicates)
      if (!contentMap.has(uniqueKey)) {
        contentMap.set(uniqueKey, {
          id: content.id,
          contentType: content.contentType,
          clarity: content.clarity,
          impact: content.impact,
          originality: content.originality,
          spam: content.spam,
          status: content.status,
          text: content.text,
          url: content.url,
          hash: content.hash,
          tiktokUpload: content.tiktokUpload,
          instagramUpload: content.instagramUpload,
          youtubeUpload: content.youtubeUpload,
          platform: platform,
          createdAt: content.createdAt,
          walletAddress: content.walletAddress,
        });
      }
    });

    // Add YouTube bookings (these are separate, won't duplicate)
    youtubeContents.forEach((content) => {
      const uniqueKey = content.id;
      if (!contentMap.has(uniqueKey)) {
        // Extract broadcast ID from youtubeUrl for contentHash
        let contentHash = null;
        if (content.youtubeUrl) {
          const match = content.youtubeUrl.match(/\/live\/([^/?]+)/);
          if (match) {
            contentHash = match[1];
          } else {
            // Fallback: try other YouTube URL formats
            const anyMatch = content.youtubeUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^/?&]+)/);
            if (anyMatch) {
              contentHash = anyMatch[1];
            }
          }
        }
        
        contentMap.set(uniqueKey, {
          id: content.id,
          title: content.title,
          description: content.description,
          platform: "youtube" as const,
          mediaType: "video" as const,
          url: content.youtubeUrl,
          contentHash: contentHash || content.youtubeUrl, // Set contentHash for FeedCard
          status: content.status,
          createdAt: content.createdAt,
          walletAddress: content.walletAddress,
        });
      }
    });

    // Convert map to array
    const allContents = Array.from(contentMap.values());

    // Sort by creation date
    allContents.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json(allContents);
  } catch (error) {
    console.error("Error fetching user content:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: "Failed to fetch content",
          details: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to fetch content",
      },
      { status: 500 }
    );
  }
}
