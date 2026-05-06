import { NextResponse } from "next/server";
import { subscribeEmail } from "@/lib/subscriptions";
import { validateEmail } from "@/lib/email-utils";
import { isPortfolioDemo } from "@/db";

export async function POST(req: Request) {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ ok: true, message: "Demo mode — subscribe skipped" });
    }

    const body = await req.json().catch(() => ({}));
    const raw = typeof body?.email === "string" ? body.email : "";
    const email = raw.trim();
    const source = typeof body?.source === "string" ? body.source : "hero";

    // Use centralized email validation
    const validation = validateEmail(email);
    if (!validation.isValid) {
      return NextResponse.json(
        {
          ok: false,
          error: validation.error || "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    const result = await subscribeEmail(email, source);

    return NextResponse.json({
      ok: true,
      created: result.created,
      already: result.already,
      message: result.message,
    });
  } catch (e) {
    console.error("Email subscription error:", e);
    return NextResponse.json(
      {
        ok: false,
        error: "Server error. Please try again.",
      },
      { status: 500 }
    );
  }
}
