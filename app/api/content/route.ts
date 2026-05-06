import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get("walletAddress");
    const platform = searchParams.get("platform");

    if (!walletAddress) {
      return NextResponse.json(
        { error: "Wallet address is required" },
        { status: 400 }
      );
    }

    // Fetch content filtered by wallet address and platform
    // All content is stored in the Content model, differentiated by contentType and upload status
    const allContentData = await prisma.content.findMany({
      where: {
        walletAddress: {
          equals: walletAddress,
          mode: "insensitive",
        },
        ...(platform &&
          platform !== "content" && {
            OR: [
              // For TikTok: check if tiktokUpload is not pending
              ...(platform === "tiktok"
                ? [{ tiktokUpload: { not: "pending" } }]
                : []),
              // For Instagram: check if instagramUpload is not pending
              ...(platform === "instagram"
                ? [{ instagramUpload: { not: "pending" } }]
                : []),
              // For YouTube: check if youtubeUpload is not pending
              ...(platform === "youtube"
                ? [{ youtubeUpload: { not: "pending" } }]
                : []),
            ],
          }),
      },
      orderBy: { createdAt: "desc" },
    });

    // Also fetch YouTube bookings if platform is youtube or all
    const youtubeContents: any[] = [];
    if (!platform || platform === "youtube") {
      const youtubeData = await prisma.streamingSlotBooking.findMany({
        where: {
          isPostedOnXValid: true,
          walletAddress: {
            equals: walletAddress,
            mode: "insensitive",
          },
        },
        orderBy: { createdAt: "desc" },
      });
      youtubeContents.push(...youtubeData);
    }

    // Separate content by platform based on upload status
    const tiktokContents = allContentData.filter(
      (c) => c.tiktokUpload !== "pending"
    );
    const instagramContents = allContentData.filter(
      (c) => c.instagramUpload !== "pending"
    );
    const content = allContentData;

    // Transform data to unified format
    const allContents = [
      // TikTok content (from Content model with tiktokUpload status)
      ...tiktokContents.map((content: any) => ({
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
        platform: "tiktok" as const,
        createdAt: content.createdAt,
        walletAddress: content.walletAddress,
      })),
      // Instagram content (from Content model with instagramUpload status)
      ...instagramContents.map((content: any) => ({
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
        instagramUpload: content.instagramUpload,
        platform: "instagram" as const,
        createdAt: content.createdAt,
        walletAddress: content.walletAddress,
      })),
      // YouTube bookings (from StreamingSlotBooking model)
      ...youtubeContents.map((content: any) => {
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
        
        return {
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
        };
      }),
      // General content (all Content model entries)
      ...content.map((content: any) => ({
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
        createdAt: content.createdAt,
        walletAddress: content.walletAddress,
      })),
    ];

    // Sort by creation date
    allContents.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Deduplicate by id so the same content (from tiktok + instagram + general spread) appears once — avoids duplicate React keys
    const seenIds = new Set<string>();
    const dedupedContents = allContents.filter((item: { id: string }) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    });

    return NextResponse.json(dedupedContents);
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
