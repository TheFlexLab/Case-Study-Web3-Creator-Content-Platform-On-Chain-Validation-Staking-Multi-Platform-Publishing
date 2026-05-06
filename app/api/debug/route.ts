import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json(
        { message: "Demo mode — debug endpoint disabled" },
        { status: 501 },
      );
    }

    // Get all environment variables for debugging
    const allEnvVars = Object.keys(process.env).filter(
      (key) =>
        key.includes("OPENAI") ||
        key.includes("DATABASE") ||
        key.includes("NODE") ||
        key.includes("AMPLIFY")
    );

    const debugInfo = {
      timestamp: new Date().toISOString(),
      environment: {
        NODE_ENV: process.env.NODE_ENV,
        hasOpenAIKey: !!process.env.OPENAI_API_KEY,
        hasDatabaseUrl: !!process.env.DATABASE_URL,
        openAIKeyLength: process.env.OPENAI_API_KEY?.length || 0,
        databaseUrlLength: process.env.DATABASE_URL?.length || 0,
        // Additional debugging info
        allRelevantEnvVars: allEnvVars.reduce((acc, key) => {
          acc[key] = {
            exists: !!process.env[key],
            length: process.env[key]?.length || 0,
            startsWith:
              process.env[key]?.substring(0, 10) + "..." || "undefined",
          };
          return acc;
        }, {} as any),
        // Check for common Amplify environment variables
        amplifyEnv: {
          AWS_REGION: process.env.AWS_REGION,
          AWS_DEFAULT_REGION: process.env.AWS_DEFAULT_REGION,
          AMPLIFY_MONOREPO_APP_ROOT: process.env.AMPLIFY_MONOREPO_APP_ROOT,
        },
      },
      prisma: {
        isInitialized: !!prisma,
        clientName: prisma?.constructor?.name || "Unknown",
      },
      database: {
        connectionStatus: "testing...",
        testQuery: "",
        error: null as any,
      },
    };

    // Test database connection
    try {
      await prisma.$connect();
      debugInfo.database.connectionStatus = "connected";

      // Test a simple query
      const testQuery = await prisma.content.count();
      debugInfo.database.testQuery = `Count query successful: ${testQuery} records`;
    } catch (dbError) {
      debugInfo.database.connectionStatus = "failed";
      debugInfo.database.error = {
        message: dbError instanceof Error ? dbError.message : "Unknown error",
        name: dbError instanceof Error ? dbError.name : "Unknown",
        stack: dbError instanceof Error ? dbError.stack : undefined,
      };
    }

    return NextResponse.json({
      success: true,
      debug: debugInfo,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error instanceof Error ? error.message : "Unknown error",
          name: error instanceof Error ? error.name : "Unknown",
          stack: error instanceof Error ? error.stack : undefined,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { testText } = body;

    if (!testText) {
      return NextResponse.json(
        {
          success: false,
          error: "testText is required",
        },
        { status: 400 }
      );
    }

    const debugInfo = {
      timestamp: new Date().toISOString(),
      testText:
        testText.substring(0, 100) + (testText.length > 100 ? "..." : ""),
      environment: {
        NODE_ENV: process.env.NODE_ENV,
        hasOpenAIKey: !!process.env.OPENAI_API_KEY,
        hasDatabaseUrl: !!process.env.DATABASE_URL,
      },
      steps: {
        textHashing: "testing...",
        openAI: "testing...",
        database: "testing...",
      },
    };

    // Test text hashing
    try {
      const crypto = require("crypto");
      const textHash = crypto
        .createHash("sha256")
        .update(testText)
        .digest("hex");
      debugInfo.steps.textHashing = `success: ${textHash.substring(0, 10)}...`;
    } catch (hashError) {
      debugInfo.steps.textHashing = `failed: ${
        hashError instanceof Error ? hashError.message : "Unknown error"
      }`;
    }

    // Test OpenAI (without making actual API call)
    try {
      const OpenAI = require("openai");
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      debugInfo.steps.openAI = "client initialized successfully";
    } catch (openaiError) {
      debugInfo.steps.openAI = `failed: ${
        openaiError instanceof Error ? openaiError.message : "Unknown error"
      }`;
    }

    // Test database operation
    try {
      await prisma.$connect();
      const testRecord = await prisma.content.create({
        data: {
          clarity: 5,
          originality: 5,
          impact: 5,
          spam: false,
          text: testText,
          url: "",
          hash: "test-hash-" + Date.now(),
          contentType: "TEXT",
        },
      });
      debugInfo.steps.database = `success: created record ${testRecord.id}`;

      // Clean up test record
      await prisma.content.delete({
        where: { id: testRecord.id },
      });
    } catch (dbError) {
      debugInfo.steps.database = `failed: ${
        dbError instanceof Error ? dbError.message : "Unknown error"
      }`;
    }

    return NextResponse.json({
      success: true,
      debug: debugInfo,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error instanceof Error ? error.message : "Unknown error",
          name: error instanceof Error ? error.name : "Unknown",
          stack: error instanceof Error ? error.stack : undefined,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
