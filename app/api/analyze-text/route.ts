import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { isPortfolioDemo } from "@/db";

// Initialize OpenAI with better error handling
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Validate environment variables
if (!process.env.OPENAI_API_KEY) {
  console.error("OPENAI_API_KEY is not set");
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
}

// Function to create a SHA-256 hash of the text
function hashText(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      const body = await req.json();
      const { text, walletAddress } = body;
      if (!text) {
        return NextResponse.json({ error: "Text is required" }, { status: 400 });
      }
      if (!walletAddress) {
        return NextResponse.json(
          { error: "Wallet address is required" },
          { status: 400 },
        );
      }
      const textHash = hashText(text);
      return NextResponse.json(
        {
          message: "Analysis completed (portfolio demo — mocked scoring)",
          data: {
            id: `portfolio-text-${Date.now()}`,
            clarity: 8,
            originality: 8,
            impact: 8,
            spam: false,
            text,
            url: "",
            hash: textHash,
            contentType: "TEXT",
            walletAddress,
            status: "pending",
            createdAt: new Date().toISOString(),
          },
        },
        { status: 200 },
      );
    }

    // Log the request body for debugging
    console.log("Request received for analyze-text");
    console.log("Environment check - NODE_ENV:", process.env.NODE_ENV);
    console.log("Environment check - OPENAI_API_KEY exists:", !!process.env.OPENAI_API_KEY);
    console.log("Environment check - DATABASE_URL exists:", !!process.env.DATABASE_URL);

    const body = await req.json();
    console.log("Request body:", body);

    const { text, walletAddress } = body;
    if (!text) {
      console.log("Text is missing in request");
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }
    if (!walletAddress) {
      console.log("Wallet address is missing in request");
      return NextResponse.json({ error: "Wallet address is required" }, { status: 400 });
    }

    // Hash the text
    const textHash = hashText(text);
    console.log("Text hash generated");

    // Test database connection
    try {
      console.log("Testing database connection...");
      await prisma.$connect();
      console.log("Database connection successful");
    } catch (dbConnectionError) {
      console.error("Database connection failed:", dbConnectionError);
      return NextResponse.json(
        {
          error: "Database connection failed",
          details: dbConnectionError instanceof Error ? dbConnectionError.message : "Unknown error",
          type: "database_connection",
          debug: {
            environment: {
              NODE_ENV: process.env.NODE_ENV,
              hasOpenAIKey: !!process.env.OPENAI_API_KEY,
              hasDatabaseUrl: !!process.env.DATABASE_URL
            },
            prisma: {
              isInitialized: !!prisma,
              clientName: prisma?.constructor?.name || "Unknown"
            },
            timestamp: new Date().toISOString()
          }
        },
        { status: 503 }
      );
    }

    try {
      // Call OpenAI for analysis
      console.log("Calling OpenAI API");
      const aiResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are an AI text evaluator. Analyze the following text and return a JSON object with the following fields:
                      - clarity (1-10): How clear and understandable the text is.
                      - originality (1-10): How original the content is.
                      - impact (1-10): How impactful or meaningful the content is.
                      - spam (true/false): Whether the content is spam.
                      - nsfw (true/false): Whether the content is Not Safe For Work (NSFW).
                      - copyrightInfringement (true/false): Whether the content potentially infringes on copyright.
                      - misinformation (true/false): Whether the content contains misinformation.
                      - duplicateContent (true/false): Whether the content is a duplicate of existing content.
                      
                      Output only valid JSON format without extra text.`
          },
          { role: "user", content: text }
        ],
        temperature: 0.3
      });
      console.log("OpenAI API response received");

      // Extract AI analysis result with better error handling
      const aiResult = aiResponse.choices[0].message?.content;
      if (!aiResult) {
        throw new Error("Empty response from OpenAI");
      }

      console.log("Raw AI result:", aiResult);

      // Parse with better error handling
      let analysis;
      try {
        analysis = JSON.parse(aiResult);
      } catch (parseError) {
        console.error("JSON parsing error:", parseError, "Raw content:", aiResult);
        throw new Error("Failed to parse OpenAI response");
      }

      // Save in MongoDB with try/catch for better error isolation
      try {
        console.log("Saving to database");
        console.log("Prisma client status:", prisma ? "initialized" : "not initialized");

        const newSubmission = await prisma.content.create({
          data: {
            clarity: analysis.clarity || 0,
            originality: analysis.originality || 0,
            impact: analysis.impact || 0,
            spam: analysis.spam || false,
            text: text,
            url: "",
            hash: textHash,
            contentType: "TEXT",
            walletAddress: walletAddress
          }
        });
        console.log("Saved to database successfully");

        return NextResponse.json({ message: "Analysis completed", data: newSubmission }, { status: 200 });
      } catch (dbError) {
        console.error("Database error details:", {
          message: dbError instanceof Error ? dbError.message : "Unknown error",
          stack: dbError instanceof Error ? dbError.stack : undefined,
          name: dbError instanceof Error ? dbError.name : undefined
        });
        throw new Error(`Database operation failed: ${dbError instanceof Error ? dbError.message : "Unknown error"}`);
      }
    } catch (aiError) {
      console.error("OpenAI API error:", aiError);
      return NextResponse.json({ error: "AI service unavailable. Please try again later." }, { status: 503 });
    }
  } catch (error: any) {
    console.error("General error in analyze-text API:", {
      message: error?.message || "Unknown error",
      stack: error?.stack,
      name: error?.name,
      cause: error?.cause
    });

    // Return more specific error information for debugging
    const errorMessage = error?.message || "Internal Server Error";
    const isDatabaseError = errorMessage.includes("Database operation failed");
    const isOpenAIError = errorMessage.includes("AI service unavailable");

    return NextResponse.json(
      {
        error: errorMessage,
        type: isDatabaseError ? "database" : isOpenAIError ? "ai" : "general",
        timestamp: new Date().toISOString(),
        debug: {
          environment: {
            NODE_ENV: process.env.NODE_ENV,
            hasOpenAIKey: !!process.env.OPENAI_API_KEY,
            hasDatabaseUrl: !!process.env.DATABASE_URL
          },
          prisma: {
            isInitialized: !!prisma,
            clientName: prisma?.constructor?.name || "Unknown"
          }
        }
      },
      { status: 500 }
    );
  }
}
