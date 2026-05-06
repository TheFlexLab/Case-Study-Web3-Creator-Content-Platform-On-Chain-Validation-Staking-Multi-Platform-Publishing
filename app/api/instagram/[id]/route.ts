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
    const { status, instagramUrl, isPostedOnXValid } = body;

    console.log(`Updating Instagram content ${id} to status: ${status}`);

    if (!status || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json(
        {
          error: "Invalid status. Must be 'pending', 'approved', or 'rejected'",
        },
        { status: 400 }
      );
    }

    if (isPortfolioDemo()) {
      return NextResponse.json({
        success: true,
        data: { id, status, instagramUrl: instagramUrl ?? null, isPostedOnXValid },
      });
    }

    // Check if content exists
    const existingContent = await (prisma as any).instagramContent.findUnique({
      where: { id },
    });

    if (!existingContent) {
      return NextResponse.json(
        {
          error: "Instagram content not found",
        },
        { status: 404 }
      );
    }

    // Update status and XValid posting status
    const updatedContent = await (prisma as any).instagramContent.update({
      where: { id },
      data: { 
        status,
        ...(isPostedOnXValid !== undefined && { isPostedOnXValid })
      },
    });

    // If approved, upload to Instagram
    if (status === "approved") {
      try {
        const { uploadToInstagram } = await import("@/lib/social-upload");
        const publishData = await uploadToInstagram({
          title: updatedContent.title,
          description: updatedContent.description,
          mediaUrl: updatedContent.mediaUrl,
          mediaType: updatedContent.mediaType as "image" | "video",
        });
        // console.log(publishData, "publish data from instagram")
        const updatedInstagramUrl = await (prisma as any).instagramContent.update({
          where: { id },
          data: { instagramUrl: publishData.permalink },
        });

        console.log(`✅ Instagram content ${id} successfully uploaded`);
      } catch (uploadError) {
        console.error("Instagram upload error:", uploadError);

        await (prisma as any).instagramContent.update({
          where: { id },
          data: { status: "pending", instagramUrl: null },
        });

        return NextResponse.json(
          {
            error: "Failed to upload to Instagram platform",
            details:
              uploadError instanceof Error ? uploadError.message : "Unknown upload error",
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: `Instagram content ${status} successfully`,
      data: updatedContent,
    });
  } catch (error) {
    console.error("Error updating Instagram content:", error);

    if (error instanceof Error) {
      if (error.message.includes("Record to update not found")) {
        return NextResponse.json(
          {
            error: "Instagram content not found",
          },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          error: "Failed to update Instagram content",
          details: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to update Instagram content",
      },
      { status: 500 }
    );
  }
}
