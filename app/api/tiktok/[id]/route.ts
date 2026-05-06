import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export const runtime = 'nodejs';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, isPostedOnXValid } = body;

    if (!status || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    if (isPortfolioDemo()) {
      return NextResponse.json({
        success: true,
        data: { id, status, isPostedOnXValid: !!isPostedOnXValid },
      });
    }

    // If approving, upload to TikTok first
    if (status === "approved") {
      try {
        // Get content details for TikTok upload
        const content = await (prisma as any).tikTokContent.findUnique({
          where: { id },
        });

        if (!content) {
          return NextResponse.json({ error: "Content not found" }, { status: 404 });
        }

        const { uploadToTikTok } = await import("@/lib/social-upload");
        await uploadToTikTok({
          title: content.title,
          description: content.description,
          videoUrl: content.videoUrl,
        });

        // Update with TikTok URL (you might want to store the actual TikTok URL here)
        const updatedContent = await (prisma as any).tikTokContent.update({
          where: { id },
          data: {
            status: status as "pending" | "approved" | "rejected",
            isPostedOnXValid,
            tiktokUrl: "https://tiktok.com/@yourusername/video/1234567890", // You might want to get this from uploadToTikTok response
          },
        });

        return NextResponse.json(updatedContent);
      } catch (uploadError) {
        console.error("TikTok upload failed:", uploadError);
        return NextResponse.json(
          {
            error: "Failed to upload to TikTok platform",
            details: uploadError instanceof Error ? uploadError.message : "Unknown error",
          },
          { status: 500 }
        );
      }
    }

    // For rejected content, just update status
    const updatedContent = await (prisma as any).tikTokContent.update({
      where: { id },
      data: {
        status: status as "pending" | "approved" | "rejected",
        isPostedOnXValid,
      },
    });

    return NextResponse.json(updatedContent);
  } catch (error) {
    console.error("Error updating TikTok content:", error);
    if (error instanceof Error && error.message.includes("Record to update not found")) {
      return NextResponse.json({ error: "TikTok content not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update TikTok content" }, { status: 500 });
  }
}