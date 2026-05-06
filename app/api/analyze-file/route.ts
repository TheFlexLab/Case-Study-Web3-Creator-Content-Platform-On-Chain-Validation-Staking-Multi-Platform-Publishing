import { db, isPortfolioDemo } from "@/db";
import { pinata } from "@/utils/pinataConfig";
import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import path from "path";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json(
        { message: "Portfolio demo — file analysis mocked", ok: true },
        { status: 200 },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const walletAddress = formData.get("walletAddress") as string;

    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }
    if (!walletAddress) {
      return NextResponse.json({ error: "Wallet address is required" }, { status: 400 });
    }

    // Upload file to Pinata (IPFS)
    const { cid } = await pinata.upload.public.file(file);
    const url = await pinata.gateways.public.convert(cid);

    // Determine file type
    const fileType = path.extname(file.name).toLowerCase();

    let analysis = null;

    if (fileType === ".txt" || fileType === ".md" || fileType === ".pdf") {
      // Convert file to text (only for text-based files)
      const buffer = await file.arrayBuffer();
      const fileText = Buffer.from(buffer).toString("utf-8");

      // Call OpenAI for text analysis
      const aiResponse = await openai.chat.completions.create({
        model: "gpt-4-turbo",
        messages: [
          {
            role: "system",
            content: `You are an expert text evaluator. Given a document, analyze its clarity, originality, and impact on a scale of 1 to 10. Return a JSON object with:
                      - clarity (1-10)
                      - originality (1-10)
                      - impact (1-10)
                      - plagiarismRisk (true/false)
                      - misinformation (true/false)
                      - spam (true/false)
                      
                      Output only valid JSON format without extra text.`
          },
          {
            role: "user",
            content: fileText.substring(0, 3000) // Limit text length for processing
          }
        ],
        max_tokens: 100
      });

      // Extract AI response
      let aiResult = aiResponse.choices[0].message?.content || "{}";
      aiResult = aiResult.replace(/```json|```/g, "").trim();
      analysis = JSON.parse(aiResult);
    }

    // Store file data in database
    const newSubmission = await db.content.create({
      data: {
        clarity: analysis?.clarity || null,
        originality: analysis?.originality || null,
        impact: analysis?.impact || null,
        spam: analysis?.spam || false,
        url: url,
        hash: cid,
        text: "",
        contentType: "FILE",
        walletAddress: walletAddress
      }
    });

    return NextResponse.json(
      {
        message: "File uploaded & analyzed successfully",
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
          name: err?.name
        }
      },
      { status: 500 }
    );
  }
}
