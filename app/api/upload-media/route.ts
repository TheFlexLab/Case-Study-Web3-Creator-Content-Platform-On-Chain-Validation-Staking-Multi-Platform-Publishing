import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { writeFile } from "fs/promises"
import { join } from "path"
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
    const media = formData.get("media") as File
    const platform = formData.get("platform") as string

    if (!title || !description || !media || !platform) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!["tiktok", "instagram"].includes(platform)) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 })
    }

    // Validate file type
    const isImage = media.type.startsWith("image/")
    const isVideo = media.type.startsWith("video/")

    if (!isImage && !isVideo) {
      return NextResponse.json({ error: "File must be an image or video" }, { status: 400 })
    }

    // For TikTok, only allow videos
    if (platform === "tiktok" && !isVideo) {
      return NextResponse.json({ error: "TikTok only supports video uploads" }, { status: 400 })
    }

    // Create unique filename
    const bytes = await media.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const hash = crypto.createHash("md5").update(buffer).digest("hex")
    const fileExtension = media.name.split(".").pop() || ""
    const filename = `${hash}.${fileExtension}`

    // Save file to public/uploads directory
    const uploadDir = join(process.cwd(), "public", "uploads")
    const filepath = join(uploadDir, filename)

    try {
      await writeFile(filepath, buffer)
    } catch (fileError) {
      console.error("File write error:", fileError)
      return NextResponse.json({ error: "Failed to save media file" }, { status: 500 })
    }

    // Determine content type based on platform and media type
    let contentType = platform.toUpperCase()
    if (platform === "instagram") {
      contentType = isImage ? "INSTAGRAM_IMAGE" : "INSTAGRAM_VIDEO"
    }

    // Save to database
    const content = await prisma.content.create({
      data: {
        contentType: contentType,
        text: `${title}\n\n${description}`,
        url: `/uploads/${filename}`,
        hash: hash,
        status: "pending",
        clarity: 0,
        impact: 0,
        originality: 0,
        spam: false,
      },
    })

    return NextResponse.json(
      {
        message: `${isImage ? "Image" : "Video"} uploaded successfully`,
        id: content.id,
        mediaType: isImage ? "image" : "video",
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json({ error: "Failed to upload media" }, { status: 500 })
  }
}
