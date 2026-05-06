import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"

export async function saveFile(file: File, directory = "uploads"): Promise<string> {
  try {
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Create upload directory if it doesn't exist
    const uploadDir = join(process.cwd(), "public", directory)
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true })
    }

    // Generate unique filename
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const fileExtension = file.name.split(".").pop() || ""
    const filename = `${timestamp}-${randomString}.${fileExtension}`

    const filepath = join(uploadDir, filename)
    await writeFile(filepath, buffer)

    return `/${directory}/${filename}`
  } catch (error) {
    console.error("File save error:", error)
    throw new Error("Failed to save file")
  }
}
