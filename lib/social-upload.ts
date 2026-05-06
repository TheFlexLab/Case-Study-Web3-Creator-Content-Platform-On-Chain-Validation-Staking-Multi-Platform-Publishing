import { prisma } from "./prisma";
import fs from "fs";
import path from "path";
import { pipeline as streamPipeline } from "stream/promises";

interface TikTokUploadData {
  title: string;
  description: string;
  videoUrl: string;
}

interface InstagramUploadData {
  title: string;
  description: string;
  mediaUrl: string;
  mediaType: "image" | "video";
}

// Check if the creator account meets requirements for unaudited apps
async function checkCreatorRequirements(accessToken: string) {
  try {
    const response = await fetch(
      "https://open.tiktokapis.com/v2/post/publish/creator_info/query/",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok || result.error?.code !== "ok") {
      throw new Error(
        `Failed to get creator info: ${
          result.error?.message || "Unknown error"
        }`
      );
    }

    return result.data;
  } catch (error) {
    console.error("Error checking creator requirements:", error);
    throw error;
  }
}

export async function uploadToTikTok(data: TikTokUploadData): Promise<void> {
  let localFilePath = "";

  try {
    // 1. Get TikTok access token from database
    const tokenRecord = await prisma.socialMediaTokens.findFirst({
      where: { platform: "TIKTOK" },
      orderBy: { updatedAt: "desc" },
    });

    const accessToken = tokenRecord?.accessToken;
    if (!accessToken) {
      throw new Error("TikTok access token not found in database");
    }

    // 2. Check creator account requirements
    console.log("🔍 Checking creator account requirements...");
    const creatorInfo = await checkCreatorRequirements(accessToken);
    console.log("👤 Creator info:", creatorInfo);

    // Check if creator can post (for unaudited apps, account must be private)
    if (!creatorInfo.creator_avatar_url) {
      throw new Error(
        "Unable to verify creator account status. Please ensure the TikTok account is properly connected."
      );
    }

    // 3. Download video to local file if it's a remote URL
    const isRemote =
      data.videoUrl.startsWith("http://") ||
      data.videoUrl.startsWith("https://");

    if (isRemote) {
      // Download Cloudinary video to temp file
      const filename = `tiktok_${Date.now()}.mp4`;
      localFilePath = path.resolve("tmp", filename);

      const res = await fetch(data.videoUrl);
      if (!res.ok || !res.body) {
        throw new Error("Failed to download video from remote URL");
      }

      // Ensure tmp directory exists
      await fs.promises.mkdir("tmp", { recursive: true });
      await streamPipeline(
        res.body as any,
        fs.createWriteStream(localFilePath)
      );

      console.log("📥 Downloaded video to:", localFilePath);
    } else {
      // Resolve local file path
      localFilePath = path.resolve(
        "public",
        data.videoUrl.startsWith("/") ? data.videoUrl.slice(1) : data.videoUrl
      );
    }

    // 4. Verify file exists
    if (!fs.existsSync(localFilePath)) {
      throw new Error(`❌ File not found at path: ${localFilePath}`);
    }

    const videoSize = fs.statSync(localFilePath).size;
    console.log(`📊 Video size: ${videoSize} bytes`);

    // 5. Check video duration if provided in creator info
    if (creatorInfo.max_video_post_duration_sec) {
      console.log(
        `⏱️ Max video duration allowed: ${creatorInfo.max_video_post_duration_sec} seconds`
      );
    }

    // 6. Initialize upload with FILE_UPLOAD method and SELF_ONLY privacy for unaudited clients
    console.log("🚀 Initializing TikTok upload...");
    const initResponse = await fetch(
      "https://open.tiktokapis.com/v2/post/publish/video/init/",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          post_info: {
            title: data.title,
            description: data.description,
            privacy_level: "SELF_ONLY", // Required for unaudited clients
            disable_duet: false,
            disable_comment: false,
            disable_stitch: false,
            video_cover_timestamp_ms: 1000,
          },
          source_info: {
            source: "FILE_UPLOAD",
            video_size: videoSize,
            chunk_size: videoSize,
            total_chunk_count: 1,
          },
        }),
      }
    );

    const initResult = await initResponse.json();
    console.log("🔄 TikTok INIT response:", initResult);

    if (!initResponse.ok || initResult.error?.code !== "ok") {
      // Handle specific error cases
      if (
        initResult.error?.code ===
        "unaudited_client_can_only_post_to_private_accounts"
      ) {
        throw new Error(
          "ACCOUNT_NOT_PRIVATE: The target TikTok account  must be set to PRIVATE for unaudited apps. Please go to TikTok app → Settings → Privacy → Private account (ON), then try again."
        );
      }

      if (initResult.error?.code === "reach_max_post_per_day") {
        throw new Error(
          "DAILY_LIMIT_REACHED: Maximum daily posts reached for this account. Please try again tomorrow."
        );
      }

      if (initResult.error?.code === "reach_max_user_per_day") {
        throw new Error(
          "USER_LIMIT_REACHED: Maximum daily users reached for unaudited app (5 users/day). Please try again tomorrow."
        );
      }

      throw new Error(
        `TikTok INIT failed: ${initResult.error?.message || "Unknown error"}`
      );
    }

    const { publish_id, upload_url } = initResult.data;
    console.log("✅ TikTok INIT successful, publish_id:", publish_id);

    // 7. Upload video file
    console.log("📤 Uploading video file...");
    const videoBuffer = fs.readFileSync(localFilePath);

    const uploadResponse = await fetch(upload_url, {
      method: "PUT",
      headers: {
        "Content-Type": "video/mp4",
        "Content-Range": `bytes 0-${videoSize - 1}/${videoSize}`,
      },
      body: videoBuffer,
    });

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      throw new Error(`Upload failed: ${uploadResponse.status} ${errorText}`);
    }

    console.log("✅ Video uploaded successfully");

    // 8. Check upload status
    console.log("⏳ Checking upload status...");
    let attempts = 0;
    const maxAttempts = 15; // Increased attempts for better reliability

    while (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 3000)); // Wait 3 seconds

      const statusResponse = await fetch(
        "https://open.tiktokapis.com/v2/post/publish/status/fetch/",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ publish_id }),
        }
      );

      const statusResult = await statusResponse.json();
      console.log(`📡 Status check ${attempts + 1}:`, statusResult);

      if (statusResult.error?.code === "ok") {
        const status = statusResult.data?.status;

        if (
          status === "PROCESSING_DOWNLOAD" ||
          status === "PROCESSING_UPLOAD"
        ) {
          console.log("⏳ Video is being processed...");
          attempts++;
          continue;
        } else if (status === "PUBLISH_COMPLETE") {
          console.log(
            "🎉 Video published successfully to TikTok (Private - SELF_ONLY)!"
          );
          console.log(
            "ℹ️ To make this video public: Go to TikTok app → Profile → Make account public → Edit video → Change privacy to 'Everyone'"
          );
          return;
        } else if (status === "FAILED") {
          const failReason = statusResult.data?.fail_reason || "Unknown error";
          throw new Error(`TikTok publish failed: ${failReason}`);
        }
      }

      attempts++;
    }

    // If we reach here, the upload might still be processing
    console.log(
      "⚠️ Upload status check timed out, but video may still be processing"
    );
    console.log(
      "ℹ️ Check the TikTok account manually to verify if the video was posted"
    );
  } catch (error) {
    console.error("❌ TikTok Upload Error:", error);

    // Provide specific error messages based on error type
    if (error instanceof Error) {
      if (error.message.includes("ACCOUNT_NOT_PRIVATE")) {
        throw new Error(
          "The TikTok account must be set to PRIVATE. Please follow these steps:\n\n1. Open TikTok mobile app\n2. Go to Profile → Settings and privacy → Privacy\n3. Turn ON 'Private account'\n4. Try uploading again"
        );
      }

      if (error.message.includes("DAILY_LIMIT_REACHED")) {
        throw new Error(
          "Daily posting limit reached for this account. Please try again tomorrow."
        );
      }

      if (error.message.includes("USER_LIMIT_REACHED")) {
        throw new Error(
          "Daily user limit reached for unaudited app (5 users per day). Please try again tomorrow."
        );
      }
    }

    throw new Error(
      `Failed to upload to TikTok: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  } finally {
    // Cleanup temp file
    if (
      localFilePath.startsWith(path.resolve("tmp")) &&
      fs.existsSync(localFilePath)
    ) {
      fs.unlinkSync(localFilePath);
      console.log("🧹 Deleted temp file:", localFilePath);
    }
  }
}

interface InstagramUploadData {
  title: string;
  description: string;
  mediaUrl: string;
  mediaType: "image" | "video";
}

export async function uploadToInstagram(data: InstagramUploadData) {
  const tokenRecord = await prisma.socialMediaTokens.findFirst({
    where: { platform: "INSTAGRAM" },
    orderBy: { updatedAt: "desc" },
  });

  if (!tokenRecord || !tokenRecord.accessToken) {
    throw new Error(
      "Instagram access token not found. Please connect your Instagram account."
    );
  }

  const accessToken = tokenRecord.accessToken;
  // const businessId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID
  // const businessId = "17841476125346912"
  const businessId = tokenRecord.openId;
  if (!businessId) {
    throw new Error("Instagram business account ID not configured.");
  }

  const mediaField =
    data.mediaType === "image"
      ? { image_url: data.mediaUrl }
      : { video_url: data.mediaUrl, media_type: "REELS" };

  // Step 1: Create media container
  const mediaRes = await fetch(
    `https://graph.facebook.com/v23.0/${businessId}/media`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        caption: `${data.title}\n\n${data.description}`,
        access_token: accessToken,
        ...mediaField,
      }),
    }
  );

  const mediaData = await mediaRes.json();
  if (!mediaRes.ok || !mediaData.id) {
    throw new Error(
      `Failed to create media container: ${
        mediaData.error?.message || "Unknown error"
      }`
    );
  }

  // Step 2: Wait for media to be ready and then publish
  console.log("⏳ Waiting for media to be ready...");
  let attempts = 0;
  const maxAttempts = 20; // Poll up to ~1 min (20 × 3s) if media still processing
  let publishData;

  while (attempts < maxAttempts) {
    await new Promise((resolve) => setTimeout(resolve, 3000)); // Wait 3 seconds (was 120000 = 2 min typo)

    const publishRes = await fetch(
      `https://graph.facebook.com/v23.0/${businessId}/media_publish`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          creation_id: mediaData.id,
          access_token: accessToken,
        }),
        signal: AbortSignal.timeout(120000), // 2 minutes timeout
      }
    );

    try {
      // Check if response is ok and has content
      if (!publishRes.ok) {
        throw new Error(`HTTP ${publishRes.status}: ${publishRes.statusText}`);
      }

      const responseText = await publishRes.text();
      console.log(`📡 Response text length: ${responseText.length}`);

      if (!responseText || responseText.trim() === "") {
        throw new Error("Empty response from Instagram API");
      }

      publishData = JSON.parse(responseText);
    } catch (error: any) {
      console.error("Response error:", error);
      if (error?.name === "AbortError") {
        console.log("⏳ Request timeout, retrying...");
      }
      attempts++;
      continue;
    }
    console.log(`📡 Publish attempt ${attempts + 1}:`, publishData);

    if (publishRes.ok && !publishData.error) {
      console.log("✅ Media published successfully!");
      break;
    }

    if (publishData.error?.code === 9007) {
      console.log("⏳ Media still processing, waiting...");
      attempts++;
      continue;
    }

    // If it's a different error, throw it
    if (publishData.error) {
      throw new Error(
        `Failed to publish media: ${
          publishData.error?.message || "Unknown error"
        }`
      );
    }
  }

  if (attempts >= maxAttempts) {
    throw new Error("Media processing timed out. Please try again later.");
  }

  const permalink = await fetch(
    `https://graph.facebook.com/v23.0/${publishData.id}?fields=permalink&access_token=${accessToken}`
  );
  const permalinkData = await permalink.json();
  console.log(permalinkData, "permalink data");
  publishData = { ...publishData, permalink: permalinkData.permalink };

  return publishData;
}

interface YouTubeUploadData {
  title: string;
  description: string;
  videoUrl: string;
}

export async function uploadToYouTube(data: YouTubeUploadData) {
  let localFilePath = "";

  try {
    console.log("🔍 Checking for YouTube access token...");
    const tokenRecord = await prisma.socialMediaTokens.findFirst({
      where: { platform: "YOUTUBE" },
      orderBy: { updatedAt: "desc" },
    });

    if (!tokenRecord || !tokenRecord.accessToken) {
      console.error("❌ YouTube access token not found in database");
      throw new Error(
        "YouTube access token not found. Please connect your YouTube account."
      );
    }

    const accessToken = tokenRecord.accessToken;
    console.log("✅ YouTube access token found");

    // Download video to local file if it's a remote URL
    const isRemote =
      data.videoUrl.startsWith("http://") ||
      data.videoUrl.startsWith("https://");

    if (isRemote) {
      // Download Cloudinary video to temp file
      const filename = `youtube_${Date.now()}.mp4`;
      localFilePath = path.resolve("tmp", filename);

      const res = await fetch(data.videoUrl);
      if (!res.ok || !res.body) {
        throw new Error("Failed to download video from remote URL");
      }

      // Ensure tmp directory exists
      await fs.promises.mkdir("tmp", { recursive: true });
      await streamPipeline(
        res.body as any,
        fs.createWriteStream(localFilePath)
      );

      console.log("📥 Downloaded video to:", localFilePath);
    } else {
      // Resolve local file path
      localFilePath = path.resolve(
        "public",
        data.videoUrl.startsWith("/") ? data.videoUrl.slice(1) : data.videoUrl
      );
    }

    // Verify file exists
    if (!fs.existsSync(localFilePath)) {
      throw new Error(`❌ File not found at path: ${localFilePath}`);
    }

    const videoSize = fs.statSync(localFilePath).size;
    console.log(`📊 Video size: ${videoSize} bytes`);

    // Upload to YouTube using Google APIs
    console.log("🚀 Uploading to YouTube...");
    console.log(`📝 Title: ${data.title}`);
    console.log(`📝 Description: ${data.description.substring(0, 50)}...`);

    // Use Google APIs to upload video
    // Note: This requires googleapis package and proper OAuth setup
    const { google } = await import("googleapis");

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: tokenRecord.refreshToken || undefined,
    });

    const youtube = google.youtube({
      version: "v3",
      auth: oauth2Client,
    });

    // Upload video
    const response = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title: data.title,
          description: data.description,
          tags: ["xvalid", "content"],
        },
        status: {
          privacyStatus: "public", // or "unlisted", "private"
        },
      },
      media: {
        body: fs.createReadStream(localFilePath),
      },
    });

    if (response.data.id) {
      const videoId = response.data.id;
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      console.log(`✅ YouTube video uploaded successfully! URL: ${videoUrl}`);
      return { videoId, videoUrl };
    } else {
      throw new Error("YouTube upload completed but no video ID returned");
    }
  } catch (error) {
    console.error("❌ YouTube Upload Error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (
      errorMessage.includes("invalid_grant") ||
      errorMessage.includes("invalid_token") ||
      errorMessage.includes("401") ||
      errorMessage.includes("403")
    ) {
      console.error(
        "🔑 YouTube token appears to be invalid or expired. Please refresh the token."
      );
    }
    throw new Error(`Failed to upload to YouTube: ${errorMessage}`);
  } finally {
    // Cleanup temp file
    if (
      localFilePath.startsWith(path.resolve("tmp")) &&
      fs.existsSync(localFilePath)
    ) {
      fs.unlinkSync(localFilePath);
      console.log("🧹 Deleted temp file:", localFilePath);
    }
  }
}
