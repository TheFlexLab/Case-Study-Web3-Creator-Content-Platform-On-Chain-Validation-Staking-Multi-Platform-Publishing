export interface FileValidationResult {
  isValid: boolean
  error?: string
  fileInfo?: {
    size: number
    type: string
    extension: string
  }
}

export function validateFile(file: File, platform: "tiktok" | "instagram"): FileValidationResult {
  const maxSizes = {
    tiktok: 500 * 1024 * 1024, // 500MB for TikTok videos
    instagram: {
      image: 30 * 1024 * 1024, // 30MB for Instagram images
      video: 100 * 1024 * 1024, // 100MB for Instagram videos
    },
  }

  const allowedTypes = {
    tiktok: ["video/mp4", "video/mov", "video/avi"],
    instagram: {
      image: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
      video: ["video/mp4", "video/mov", "video/avi"],
    },
  }

  const fileExtension = file.name.split(".").pop()?.toLowerCase() || ""
  const isImage = file.type.startsWith("image/")
  const isVideo = file.type.startsWith("video/")

  // Platform-specific validation
  if (platform === "tiktok") {
    if (!isVideo) {
      return {
        isValid: false,
        error: "TikTok only supports video files",
      }
    }

    if (!allowedTypes.tiktok.includes(file.type)) {
      return {
        isValid: false,
        error: "TikTok supports only MP4, MOV, and AVI video formats",
      }
    }

    if (file.size > maxSizes.tiktok) {
      return {
        isValid: false,
        error: "TikTok video file size must be less than 500MB",
      }
    }
  } else if (platform === "instagram") {
    if (!isImage && !isVideo) {
      return {
        isValid: false,
        error: "Instagram supports only image and video files",
      }
    }

    if (isImage) {
      if (!allowedTypes.instagram.image.includes(file.type)) {
        return {
          isValid: false,
          error: "Instagram supports only JPEG, PNG, and WebP image formats",
        }
      }

      if (file.size > maxSizes.instagram.image) {
        return {
          isValid: false,
          error: "Instagram image file size must be less than 30MB",
        }
      }
    } else if (isVideo) {
      if (!allowedTypes.instagram.video.includes(file.type)) {
        return {
          isValid: false,
          error: "Instagram supports only MP4, MOV, and AVI video formats",
        }
      }

      if (file.size > maxSizes.instagram.video) {
        return {
          isValid: false,
          error: "Instagram video file size must be less than 100MB",
        }
      }
    }
  }

  return {
    isValid: true,
    fileInfo: {
      size: file.size,
      type: file.type,
      extension: fileExtension,
    },
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}
