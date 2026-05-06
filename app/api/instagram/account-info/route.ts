import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPortfolioDemo } from "@/db";

export async function GET() {
  try {
    if (isPortfolioDemo()) {
      return NextResponse.json({ id: "portfolio", username: "portfolio_demo" });
    }

    const tokenRecord = await prisma.socialMediaTokens.findFirst({
      where: { platform: "INSTAGRAM" },
      orderBy: { updatedAt: "desc" },
    });

    const accessToken = tokenRecord?.accessToken;
    if (!accessToken) {
      return NextResponse.json({ error: "Instagram access token not found" }, { status: 401 });
    }
    console.log(accessToken, "accessToken")
    // const getId = await fetch(
    // // `https://graph.instagram.com/me?fields=id,username,account_type,media_count&access_token=${accessToken}`
    //   `${process.env.GRAPH_API}/me?fields=id&access_token=${accessToken}`

    // );
    // const instaAccountID = await getId.json()
    // console.log(instaAccountID?.id, "insta id")
    const profileUrl = `${process.env.GRAPH_API}/me?fields=id,name,instagram_business_account&access_token=${accessToken}`
    const profileRes = await fetch(profileUrl)
    // console.log(`https://graph.instagram.com/me?fields=id,username,account_type,media_count&access_token=${accessToken}`)
    console.log(profileUrl, "profile url")

    const profileData = await profileRes.json();
    console.log(profileData, "profile data received from Instagram");

    if (!profileRes.ok || profileData.error) {
      return NextResponse.json(
        { error: "Failed to fetch account info", details: profileData.error?.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      username: profileData.name,
      name: profileData.name,
      profile_picture_url: `https://ui-avatars.com/api/?name=${profileData.name}&background=random`,
      // is_business: profileData.account_type === "BUSINESS",
      is_business: true, // Hardcoded for demo purposes
      is_private: false, // Not available in Instagram Graph API
    });
  } catch (error) {
    console.error("Instagram account info error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
