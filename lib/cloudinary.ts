// import { v2 as cloudinary } from "cloudinary"

// // Configure Cloudinary
// cloudinary.config({
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key: process.env.CLOUDINARY_API_KEY,
//   api_secret: process.env.CLOUDINARY_API_SECRET,
// })

// export interface CloudinaryUploadResult {
//   public_id: string
//   secure_url: string
//   resource_type: string
//   format: string
//   bytes: number
// }

// export async function uploadToCloudinary(
//   buffer: Buffer,
//   options: {
//     folder?: string
//     resource_type?: "image" | "video" | "auto"
//     public_id?: string
//   } = {},
// ): Promise<CloudinaryUploadResult> {
//   try {
//     return new Promise((resolve, reject) => {
//       const uploadOptions = {
//         folder: options.folder || "social-media-uploads",
//         resource_type: options.resource_type || "auto",
//         public_id: options.public_id,
//         quality: "auto",
//         fetch_format: "auto",
//       }

//       cloudinary.uploader
//         .upload_stream(uploadOptions, (error, result) => {
//           if (error) {
//             console.error("Cloudinary upload error:", error)
//             reject(new Error(`Cloudinary upload failed: ${error.message}`))
//           } else if (result) {
//             resolve({
//               public_id: result.public_id,
//               secure_url: result.secure_url,
//               resource_type: result.resource_type,
//               format: result.format,
//               bytes: result.bytes,
//             })
//           } else {
//             reject(new Error("Cloudinary upload failed: No result returned"))
//           }
//         })
//         .end(buffer)
//     })
//   } catch (error) {
//     console.error("Cloudinary configuration error:", error)
//     throw new Error("Failed to configure Cloudinary upload")
//   }
// }

// export async function deleteFromCloudinary(publicId: string): Promise<void> {
//   try {
//     await cloudinary.uploader.destroy(publicId)
//   } catch (error) {
//     console.error("Cloudinary delete error:", error)
//     throw new Error("Failed to delete from Cloudinary")
//   }
// }











import { v2 as cloudinary } from "cloudinary"

// Configure Cloudinary with better error handling
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
  console.warn("Cloudinary environment variables are not properly configured")
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

export interface CloudinaryUploadResult {
  public_id: string
  secure_url: string
  resource_type: string
  format: string
  bytes: number
  width?: number
  height?: number
  duration?: number
}

export async function uploadToCloudinary(
  buffer: Buffer,
  options: {
    folder?: string
    resource_type?: "image" | "video" | "auto"
    public_id?: string
  } = {},
): Promise<CloudinaryUploadResult> {
  try {
    // Validate Cloudinary configuration
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      throw new Error("Cloudinary configuration is missing. Please check your environment variables.")
    }

    console.log("Starting Cloudinary upload with options:", {
      folder: options.folder,
      resource_type: options.resource_type,
      bufferSize: buffer.length,
    })

    return new Promise((resolve, reject) => {
      const uploadOptions = {
        folder: options.folder || "social-media-uploads",
        resource_type: options.resource_type || "auto",
        public_id: options.public_id,
        quality: "auto",
        fetch_format: "auto",
        timeout: 120000, // 2 minutes timeout
        chunk_size: 6000000, // 6MB chunks for large files
      }

      // Add video-specific options
      if (options.resource_type === "video") {
        Object.assign(uploadOptions, {
        //   video_codec: "auto",
        //   audio_codec: "auto",
          format: "mp4",
        })
      }

      console.log("Cloudinary upload options:", uploadOptions)

      const uploadStream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
        if (error) {
          console.error("Cloudinary upload error details:", {
            message: error.message,
            name: error.name,
            http_code: error.http_code,
            error: error,
          })

          // Provide more specific error messages
          let errorMessage = "Upload failed"
          if (error.http_code === 401) {
            errorMessage = "Invalid Cloudinary credentials"
          } else if (error.http_code === 400) {
            errorMessage = "Invalid file format or corrupted file"
          } else if (error.http_code === 413) {
            errorMessage = "File too large for upload"
          } else if (error.http_code === 500) {
            errorMessage = "Cloudinary server error - please try again"
          } else if (error.message) {
            errorMessage = error.message
          }

          reject(new Error(`Cloudinary upload failed: ${errorMessage}`))
        } else if (result) {
          console.log("Cloudinary upload successful:", {
            public_id: result.public_id,
            secure_url: result.secure_url,
            resource_type: result.resource_type,
            format: result.format,
            bytes: result.bytes,
          })

          resolve({
            public_id: result.public_id,
            secure_url: result.secure_url,
            resource_type: result.resource_type,
            format: result.format,
            bytes: result.bytes,
            width: result.width,
            height: result.height,
            duration: result.duration,
          })
        } else {
          reject(new Error("Cloudinary upload failed: No result returned"))
        }
      })

      // Handle stream errors
      uploadStream.on("error", (streamError) => {
        console.error("Upload stream error:", streamError)
        reject(new Error(`Upload stream error: ${streamError.message}`))
      })

      // Write buffer to stream
      uploadStream.end(buffer)
    })
  } catch (error) {
    console.error("Cloudinary configuration error:", error)
    throw new Error(
      `Failed to configure Cloudinary upload: ${error instanceof Error ? error.message : "Unknown error"}`,
    )
  }
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  try {
    const result = await cloudinary.uploader.destroy(publicId)
    console.log("Cloudinary delete result:", result)
  } catch (error) {
    console.error("Cloudinary delete error:", error)
    throw new Error(`Failed to delete from Cloudinary: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

// Test Cloudinary connection
export async function testCloudinaryConnection(): Promise<boolean> {
  try {
    await cloudinary.api.ping()
    console.log("✅ Cloudinary connection successful")
    return true
  } catch (error) {
    console.error("❌ Cloudinary connection failed:", error)
    return false
  }
}
