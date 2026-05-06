import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { uploadToCloudinary, testCloudinaryConnection } from "@/lib/cloudinary"
import { validateFile } from "@/lib/validation"
import crypto from "crypto"
import { isPortfolioDemo } from "@/db"

export async function POST(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ message: "Demo mode — feature removed" }, { status: 501 })
    }

    const formData = await request.formData()
    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const file = formData.get("file") as File
    const platform = formData.get("platform") as string
    const walletAddress = formData.get("walletAddress") as string

    console.log("Upload request received:", {
      title: title?.substring(0, 50),
      description: description?.substring(0, 50),
      platform,
      fileSize: file?.size,
      fileName: file?.name,
      fileType: file?.type,
      wallet: walletAddress
    })

    // Validation
    if (!title?.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    if (!description?.trim()) {
      return NextResponse.json({ error: "Description is required" }, { status: 400 })
    }

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 })
    }

    if (!platform || !["tiktok", "instagram"].includes(platform)) {
      return NextResponse.json({ error: "Invalid platform. Must be 'tiktok' or 'instagram'" }, { status: 400 })
    }

    // File validation
    const validationResult = validateFile(file, platform as "tiktok" | "instagram")
    if (!validationResult.isValid) {
      return NextResponse.json({ error: validationResult.error }, { status: 400 })
    }

    // Test Cloudinary connection first
    const cloudinaryConnected = await testCloudinaryConnection()
    if (!cloudinaryConnected) {
      return NextResponse.json(
        {
          error: "Cloud storage service is unavailable",
          details: "Please try again later or contact support",
        },
        { status: 503 },
      )
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Generate hash for deduplication
    const hash = crypto.createHash("md5").update(buffer).digest("hex")

    console.log("File processed:", {
      hash,
      bufferSize: buffer.length,
      originalSize: file.size,
    })

    // Check for duplicate uploads
    if (platform === "tiktok") {
      const existingTikTok = await (prisma as any).tikTokContent.findFirst({
        where: { hash },
      })
      if (existingTikTok) {
        return NextResponse.json(
          {
            error: "This video has already been uploaded to TikTok",
          },
          { status: 409 },
        )
      }
    } else {
      // Instagram: unified storage uses `Content` model
      const existingInstagram = await prisma.content.findFirst({
        where: { hash },
      })
      if (existingInstagram) {
        return NextResponse.json(
          {
            error: "This media has already been uploaded to Instagram",
          },
          { status: 409 },
        )
      }
    }

    // Determine resource type
    const isVideo = file.type.startsWith("video/")
    const resourceType = isVideo ? "video" : "image"

    // Upload to Cloudinary with retry logic
    console.log("Uploading to Cloudinary...")
    let cloudinaryResult
    let retryCount = 0
    const maxRetries = 3

    while (retryCount < maxRetries) {
      try {
        cloudinaryResult = await uploadToCloudinary(buffer, {
          folder: `social-media/${platform}`,
          resource_type: resourceType,
          public_id: `${platform}_${hash}_${Date.now()}`,
        })
        break // Success, exit retry loop
      } catch (uploadError) {
        retryCount++
        console.error(`Cloudinary upload attempt ${retryCount} failed:`, uploadError)

        if (retryCount >= maxRetries) {
          throw uploadError // Re-throw after max retries
        }

        // Wait before retry (exponential backoff)
        await new Promise((resolve) => setTimeout(resolve, Math.pow(2, retryCount) * 1000))
      }
    }

    if (!cloudinaryResult) {
      throw new Error("Failed to upload to Cloudinary after multiple attempts")
    }

    console.log("Cloudinary upload successful:", {
      public_id: cloudinaryResult.public_id,
      secure_url: cloudinaryResult.secure_url,
      bytes: cloudinaryResult.bytes,
    })

    // Save to appropriate database table
    let savedContent

    if (platform === "tiktok") {
      savedContent = await (prisma as any).tikTokContent.create({
        data: {
          title: title.trim(),
          description: description.trim(),
          videoUrl: cloudinaryResult.secure_url,
          cloudinaryId: cloudinaryResult.public_id,
          walletAddress: walletAddress,
          hash,
          status: "pending",
        },
      })
      console.log("TikTok content saved to database:", savedContent.id)
    } else if (platform === "instagram") {
      // Instagram: unified storage uses `Content` model
      const contentType = file.type.startsWith("image/") ? "IMAGE" : "VIDEO"
      savedContent = await prisma.content.create({
        data: {
          contentType,
          // Cron uses `content.text` as caption/description.
          text: description.trim(),
          url: cloudinaryResult.secure_url,
          walletAddress,
          hash,
        },
      })
      console.log("Instagram content saved to database:", savedContent.id)
    }

    const mediaType = file.type.startsWith("image/") ? "Image" : "Video"

    return NextResponse.json(
      {
        success: true,
        message: `${mediaType} uploaded successfully! Waiting for admin approval.`,
        data: {
          id: savedContent?.id,
          platform,
          mediaType: file.type.startsWith("image/") ? "image" : "video",
          cloudinaryUrl: cloudinaryResult.secure_url,
          fileSize: cloudinaryResult.bytes,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Upload error:", error)

    // Detailed error logging
    if (error instanceof Error) {
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
        name: error.name,
      })

      // Handle specific error types
      if (error.message.includes("Cloudinary")) {
        return NextResponse.json(
          {
            error: "Failed to upload media to cloud storage",
            details: error.message.includes("credentials")
              ? "Cloud storage configuration error"
              : "Please try again or contact support if the problem persists",
          },
          { status: 500 },
        )
      }

      if (error.message.includes("Prisma") || error.message.includes("database")) {
        return NextResponse.json(
          {
            error: "Database error occurred",
            details: "Please try again later",
          },
          { status: 500 },
        )
      }

      return NextResponse.json(
        {
          error: "Upload failed",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        error: "An unexpected error occurred",
        details: "Please try again later",
      },
      { status: 500 },
    )
  }
}