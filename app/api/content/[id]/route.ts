import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!status || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    if (isPortfolioDemo()) {
      return NextResponse.json({
        success: true,
        message: `Content ${status} (portfolio demo)`,
        data: {
          id,
          status,
          text: "Portfolio demo",
          url: "",
          contentType: "TEXT",
        },
      });
    }

    const updatedContent = await prisma.content.update({
      where: { id },
      data: { status },
    });

    // If approved, simulate platform upload
    if (status === "approved") {
      const [title, , ...descriptionParts] = updatedContent.text.split("\n");
      const description = descriptionParts.join("\n");

      console.log(`Content approved for ${updatedContent.contentType}:`, {
        title,
        description,
        url: updatedContent.url,
      });

      // Simulate successful upload
      console.log(`Successfully uploaded to ${updatedContent.contentType}`);
    }

    return NextResponse.json(updatedContent);
  } catch (error) {
    console.error("Error updating content:", error);
    if (error instanceof Error && error.message.includes("Record to update not found")) {
      return NextResponse.json({ error: "Content not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update content" }, { status: 500 });
  }
}
