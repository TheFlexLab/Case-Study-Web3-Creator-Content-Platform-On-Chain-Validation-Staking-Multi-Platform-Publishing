import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { isPortfolioDemo } from "@/db";
import ffmpeg from "fluent-ffmpeg";
import fs from "fs";
import path from "path";
import os from "os";
import { promisify } from "util";
import { pinata } from "@/utils/pinataConfig";
import { db } from "@/db";

// Set FFmpeg path manually (update this based on your OS)
const ffmpegPath =
  process.platform === "win32"
    ? "C:\\ffmpeg\\bin\\ffmpeg.exe" // Windows
    : process.env.FFMPEG_PATH || "/usr/bin/ffmpeg"; // Linux/Mac or AWS Lambda

// Only set FFmpeg path if it exists
try {
  if (fs.existsSync(ffmpegPath)) {
    ffmpeg.setFfmpegPath(ffmpegPath);
  }
} catch (error) {
  console.warn("FFmpeg not found, will use fallback analysis");
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const writeFile = promisify(fs.writeFile);

export async function POST(req: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json(
        { message: "Portfolio demo — video analysis mocked", ok: true },
        { status: 200 },
      );
    }

    const formData = await req.formData();
    const video = formData.get("video") as File;
    const walletAddress = formData.get("walletAddress") as string;

    if (!video) {
      return NextResponse.json({ error: "Video is required" }, { status: 400 });
    }
    if (!walletAddress) {
      return NextResponse.json({ error: "Wallet address is required" }, { status: 400 });
    }

    // Use system temp directory
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(tempDir, video.name);

    // Ensure temp directory exists
    fs.mkdirSync(tempDir, { recursive: true });

    // Save video to temp file
    await writeFile(tempFilePath, Buffer.from(await video.arrayBuffer()));

    // Create frames directory
    const framesDir = path.join(tempDir, "frames");
    fs.mkdirSync(framesDir, { recursive: true });

    // Extract frames from video
    let frameExtractionSuccess = false;
    try {
      await new Promise((resolve, reject) => {
        ffmpeg(tempFilePath)
          .output(`${framesDir}/frame-%02d.png`)
          .frames(3) // Extract 3 frames
          .on("end", () => {
            frameExtractionSuccess = true;
            resolve(true);
          })
          .on("error", (err) => {
            console.warn("FFmpeg frame extraction failed:", err);
            frameExtractionSuccess = false;
            resolve(false);
          })
          .run();
      });
    } catch (error) {
      console.warn("FFmpeg not available, using fallback analysis");
      frameExtractionSuccess = false;
    }

    // Analyze frames using OpenAI
    let results = [];

    if (frameExtractionSuccess) {
      const frames = fs.readdirSync(framesDir);

      for (const frame of frames) {
        const framePath = path.join(framesDir, frame);
        const base64Image = fs.readFileSync(framePath).toString("base64");

        const aiResponse = await openai.chat.completions.create({
          // Frames are images; use a vision-capable model.
          model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are an expert image evaluator. Given an image, analyze its clarity, impact, and originality on a scale of 1 to 10. return a JSON object with fields: 
                      - clarity (1-10)
                      - originality (1-10)
                      - impact (1-10)
                      - spam (true/false).
                      
                      Output only valid JSON format without extra text.`
            },
            {
              role: "user",
              content: [
                { type: "text", text: "Analyze this frame." },
                {
                  type: "image_url",
                  image_url: { url: `data:image/png;base64,${base64Image}` }
                }
              ]
            }
          ],
          max_tokens: 100
        });

        const content = aiResponse.choices[0].message?.content?.replace(/```json|```/g, "").trim();
        const analysis = JSON.parse(content || "{}");
        results.push(analysis);
      }
    } else {
      // Fallback analysis based on video metadata
      const videoSize = (await video.arrayBuffer()).byteLength;
      const videoType = video.type;
      const videoName = video.name;

      const aiResponse = await openai.chat.completions.create({
        model: "gpt-4-turbo",
        messages: [
          {
            role: "system",
            content: `You are an expert video content evaluator. Analyze video content based on metadata and provide scores. Return a JSON object with fields:
                    - clarity (1-10): Video quality and clarity
                    - originality (1-10): How original and creative the content is
                    - impact (1-10): Potential impact and engagement
                    - spam (true/false): Whether content appears to be spam
                    
                    Consider factors like:
                    - File size (larger files often indicate higher quality)
                    - File type (MP4, MOV are generally better than others)
                    - Filename (descriptive names suggest better content)
                    
                    Output only valid JSON format without extra text.`
          },
          {
            role: "user",
            content: `Analyze this video:
                    - Filename: ${videoName}
                    - File type: ${videoType}
                    - File size: ${(videoSize / 1024 / 1024).toFixed(2)} MB
                    
                    Provide analysis scores.`
          }
        ],
        max_tokens: 150
      });

      const content = aiResponse.choices[0].message?.content?.replace(/```json|```/g, "").trim();
      try {
        const analysis = JSON.parse(content || "{}");
        results.push(analysis);
      } catch (parseError) {
        // Fallback scores if JSON parsing fails
        results.push({
          clarity: 7,
          originality: 6,
          impact: 6,
          spam: false
        });
      }
    }

    // Compute average scores
    const avgScores = results.reduce(
      (acc, cur) => {
        acc.clarity += cur.clarity || 0;
        acc.originality += cur.originality || 0;
        acc.impact += cur.impact || 0;
        acc.spam += cur.spam ? 1 : 0;
        return acc;
      },
      { clarity: 0, originality: 0, impact: 0, spam: 0 }
    );

    const totalFrames = results.length;
    const finalAnalysis = {
      clarity: avgScores.clarity / totalFrames,
      originality: avgScores.originality / totalFrames,
      impact: avgScores.impact / totalFrames,
      spam: avgScores.spam > totalFrames / 2 // Majority rule for spam
    };

    // Cleanup temp files
    try {
      fs.unlinkSync(tempFilePath);
    } catch (error) {
      console.warn("Could not delete temp file:", error);
    }

    try {
      if (fs.existsSync(framesDir)) {
        fs.rmSync(framesDir, { recursive: true, force: true });
      }
    } catch (error) {
      console.warn("Could not delete frames directory:", error);
    }

    if (avgScores.spam) {
      return NextResponse.json({ error: "Video contains spam" }, { status: 400 });
    }

    // Upload to Pinata (IPFS)
    const { cid } = await pinata.upload.public.file(video);
    const url = await pinata.gateways.public.convert(cid);

    // Store data in database
    const newSubmission = await db.content.create({
      data: {
        clarity: finalAnalysis.clarity,
        originality: finalAnalysis.originality,
        impact: finalAnalysis.impact,
        spam: finalAnalysis.spam,
        text: "",
        url: url,
        hash: cid,
        contentType: "VIDEO",
        walletAddress: walletAddress
      }
    });

    return NextResponse.json({
      message: "Video Analysis Completed",
      data: newSubmission
    });
  } catch (error) {
    const err = error as any;
    console.error("analyze-image: error", {
      message: err?.message,
      code: err?.code,
      param: err?.param,
      status: err?.status,
      name: err?.name
    });

    // Expose the non-sensitive error details so production debugging is possible.
    return NextResponse.json(
      {
        error: "Internal Server Error",
        details: {
          message: err?.message,
          code: err?.code,
          param: err?.param,
          status: err?.status,
          name: err?.name
        }
      },
      { status: 500 }
    );
  }
}
