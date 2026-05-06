import { google } from "googleapis";
import { NextResponse } from "next/server";
import { isPortfolioDemo } from "@/db";

const CLIENT_ID = process.env.CLIENT_ID!;
const CLIENT_SECRET = process.env.CLIENT_SECRET!;
const REDIRECT_URI = process.env.REDIRECT_URI!;

const oauth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URI
);

export async function GET() {
  if (isPortfolioDemo()) {
    const base =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3000";
    return NextResponse.redirect(
      `${base.replace(/\/$/, "")}/admin/dashboard/youtube?portfolio_oauth=demo`,
    );
  }

  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: [
      "https://www.googleapis.com/auth/youtube",
      "https://www.googleapis.com/auth/youtube.force-ssl",
    ],
    prompt: "consent",
  });

  return NextResponse.redirect(url);
}
