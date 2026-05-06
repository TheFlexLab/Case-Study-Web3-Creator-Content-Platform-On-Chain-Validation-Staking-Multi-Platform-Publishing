import { db, isPortfolioDemo } from "@/db";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json(
        { message: "Portfolio demo — image analysis mocked", ok: true },
        { status: 200 },
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: "OPENAI_API_KEY is missing" }, { status: 500 });
    }

    if (!process.env.PINATA_JWT || !process.env.NEXT_PUBLIC_GATEWAY_URL) {
      return NextResponse.json(
        {
          error: "Pinata env vars are missing",
          details: {
            PINATA_JWT: !!process.env.PINATA_JWT,
            NEXT_PUBLIC_GATEWAY_URL: !!process.env.NEXT_PUBLIC_GATEWAY_URL
          }
        },
        { status: 500 }
      );
    }

    // Lazily initialize SDKs so missing env vars surface as JSON
    // (module-level initialization can crash before this handler's try/catch).
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const { pinata } = await import("@/utils/pinataConfig");

    const formData = await req.formData();
    const image = formData.get("image") as File;
    const walletAddress = formData.get("walletAddress") as string;

    if (!image) {
      return NextResponse.json({ error: "Image is required" }, { status: 400 });
    }
    if (!walletAddress) {
      return NextResponse.json({ error: "Wallet address is required" }, { status: 400 });
    }

    // Upload to Pinata (IPFS)
    const { cid } = await pinata.upload.public.file(image);
    const url = await pinata.gateways.public.convert(cid);

    // Convert image to base64 for AI analysis
    const buffer = await image.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString("base64");
    const mimeType = image.type || "image/png";

    // Call OpenAI Vision API
    const aiResponse = await openai.chat.completions.create({
      // `image_url` inputs are only supported by certain vision-capable models.
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are an expert image evaluator. Given an image, analyze its clarity, impact, and originality on a scale of 1 to 10. Return a JSON object with fields:
                    - clarity (1-10)
                    - originality (1-10)
                    - impact (1-10)
                    - spam (true/false)
                    - nsfw (true/false)
                    - copyrightInfringement (true/false)
                    - misinformation (true/false)
                    - duplicateContent (true/false)
                    
                    Output only valid JSON format without extra text.`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyze this image and provide clarity, impact, and originality scores."
            },
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${base64Image}` }
            }
          ]
        }
      ],
      max_tokens: 100
    });

    // Extract AI response
    let aiResult = aiResponse.choices[0].message?.content || "{}";
    aiResult = aiResult.replace(/```json|```/g, "").trim();
    const analysis = JSON.parse(aiResult);

    // Store data in database
    const newSubmission = await db.content.create({
      data: {
        clarity: analysis.clarity,
        originality: analysis.originality,
        impact: analysis.impact,
        spam: analysis.spam,
        text: "",
        url: url,
        hash: cid,
        contentType: "PICTURE",
        walletAddress: walletAddress
      }
    });

    return NextResponse.json(
      {
        message: "Image uploaded & analyzed successfully",
        data: newSubmission
      },
      { status: 200 }
    );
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
          name: err?.name,
          stack: process.env.NODE_ENV === "development" ? err?.stack : undefined
        }
      },
      { status: 500 }
    );
  }
}
