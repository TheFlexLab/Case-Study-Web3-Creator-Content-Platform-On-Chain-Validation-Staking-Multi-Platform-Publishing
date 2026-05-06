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
    const video = formData.get("video") as File
    const platform = formData.get("platform") as string

    if (!title || !description || !video || !platform) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!["tiktok", "instagram"].includes(platform)) {
      return NextResponse.json({ error: "Invalid platform" }, { status: 400 })
    }

    // Create unique filename
    const bytes = await video.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const hash = crypto.createHash("md5").update(buffer).digest("hex")
    const filename = `${hash}-${video.name}`

    // Save file to public/uploads directory
    const uploadDir = join(process.cwd(), "public", "uploads")
    const filepath = join(uploadDir, filename)

    try {
      await writeFile(filepath, buffer)
    } catch (fileError) {
      console.error("File write error:", fileError)
      return NextResponse.json({ error: "Failed to save video file" }, { status: 500 })
    }

    // Save to database
    const content = await prisma.content.create({
      data: {
        contentType: platform.toUpperCase(),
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
        message: "Video uploaded successfully",
        id: content.id,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json({ error: "Failed to upload video" }, { status: 500 })
  }
}
