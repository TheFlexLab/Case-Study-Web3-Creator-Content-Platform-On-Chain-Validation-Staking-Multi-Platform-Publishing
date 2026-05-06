import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isPortfolioDemo } from "@/db"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    if (!status || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid status. Must be pending, approved, or rejected" }, { status: 400 })
    }

    if (isPortfolioDemo()) {
      return NextResponse.json({
        success: true,
        message: `Content ${status} successfully (portfolio demo)`,
        data: {
          id,
          status,
          text: "Portfolio demo row",
          url: "",
          hash: "0x0",
          contentType: "TEXT",
          walletAddress: "0x0000000000000000000000000000000000000000",
          clarity: 0,
          impact: 0,
          originality: 0,
          spam: false,
          createdAt: new Date().toISOString(),
        },
      })
    }

    // Check if content exists
    const existingContent = await prisma.content.findUnique({
      where: { id },
    })

    if (!existingContent) {
      return NextResponse.json({ error: "Content not found" }, { status: 404 })
    }

    // Update content status
    const updatedContent = await prisma.content.update({
      where: { id },
      data: { status },
    })

    // If approved, trigger platform upload
    if (status === "approved") {
      try {
        await handlePlatformUpload(updatedContent)
      } catch (uploadError) {
        console.error("Platform upload error:", uploadError)
        // Revert status if upload fails
        await prisma.content.update({
          where: { id },
          data: { status: "pending" },
        })

        return NextResponse.json(
          { error: "Failed to upload to platform. Status reverted to pending." },
          { status: 500 },
        )
      }
    }

    return NextResponse.json({
      success: true,
      message: `Content ${status} successfully`,
      data: updatedContent,
    })
  } catch (error) {
    console.error("Error updating content:", error)
    return NextResponse.json({ error: "Failed to update content status" }, { status: 500 })
  }
}

async function handlePlatformUpload(content: any) {
  const [title, , ...descriptionParts] = content.text.split("\n")
  const description = descriptionParts.join("\n")

  switch (content.contentType) {
    case "TIKTOK":
      await uploadToTikTok({
        title,
        description,
        videoUrl: content.url,
      })
      break

    case "INSTAGRAM_IMAGE":
      await uploadToInstagram({
        title,
        description,
        mediaUrl: content.url,
        mediaType: "image",
      })
      break

    case "INSTAGRAM_VIDEO":
      await uploadToInstagram({
        title,
        description,
        mediaUrl: content.url,
        mediaType: "video",
      })
      break

    default:
      throw new Error(`Unsupported content type: ${content.contentType}`)
  }
}

async function uploadToTikTok(data: { title: string; description: string; videoUrl: string }) {
  // TODO: Implement actual TikTok API integration
  console.log("Uploading to TikTok:", data)

  // Simulate API call
  await new Promise((resolve) => setTimeout(resolve, 1000))

  // For now, just log the upload
  console.log("TikTok upload completed successfully")
}

async function uploadToInstagram(data: {
  title: string
  description: string
  mediaUrl: string
  mediaType: "image" | "video"
}) {
  // TODO: Implement actual Instagram API integration
  console.log("Uploading to Instagram:", data)

  // Simulate API call
  await new Promise((resolve) => setTimeout(resolve, 1000))

  // For now, just log the upload
  console.log("Instagram upload completed successfully")
}
