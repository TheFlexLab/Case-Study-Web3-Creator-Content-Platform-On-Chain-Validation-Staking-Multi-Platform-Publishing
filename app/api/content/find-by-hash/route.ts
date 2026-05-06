import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function POST(request: NextRequest) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ message: "Demo mode — feature removed" }, { status: 501 });
    }

    // Check if request has body
    const contentType = request.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 400 });
    }

    // Get request body
    const body = await request.text();
    if (!body || body.trim() === "") {
      return NextResponse.json({ error: "Request body is required" }, { status: 400 });
    }

    // Parse JSON safely
    let requestData;
    try {
      requestData = JSON.parse(body);
    } catch (parseError) {
      return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 });
    }

    const { hash } = requestData;

    if (!hash) {
      return NextResponse.json({ error: "Hash is required" }, { status: 400 });
    }

    // Find content by hash in MongoDB
    const content = await prisma.content.findFirst({
      where: { hash },
    });

    if (!content) {
      return NextResponse.json({ error: "Content not found" }, { status: 404 });
    }

    return NextResponse.json(content);
  } catch (error) {
    console.error("Error finding content by hash:", error);
    return NextResponse.json({ error: "Failed to find content" }, { status: 500 });
  }
}
