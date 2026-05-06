import { saveInstagramTokens } from "@/lib/instagram-tokens";
import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { isPortfolioDemo } from "@/db";

const {
  INSTAGRAM_APP_ID,
  INSTAGRAM_APP_SECRET,
  INSTAGRAM_REDIRECT_URI,
  GRAPH_API
} = process.env;

function getAbsoluteUrl(req: NextRequest, path: string) {
  // Try to get stored origin from cookie first
  const storedOrigin = req.cookies.get("oauthOrigin")?.value;
  if (storedOrigin) {
    return `${storedOrigin}${path}`;
  }
  // Fallback to request URL
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}${path}`;
}

export async function GET(req: NextRequest) {
  if (isPortfolioDemo()) {
    const base =
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      new URL(req.url).origin;
    return NextResponse.redirect(
      `${String(base).replace(/\/$/, "")}/admin/dashboard/instagram?portfolio_oauth=demo`,
    );
  }

  const url =  req.nextUrl;
  const code  = url.searchParams.get("code");
  if(!code){
    return NextResponse.json({ error: "code not found" }, { status: 400 });
  }
  const tokenRes = await axios.get(`${GRAPH_API}/oauth/access_token`, {
      params: {
        client_id: INSTAGRAM_APP_ID,
        client_secret: INSTAGRAM_APP_SECRET,
        redirect_uri: INSTAGRAM_REDIRECT_URI,
        code: code
      }
    });

    const shortToken = tokenRes.data.access_token;
    console.log(shortToken, "short token")

    // Exchange for long-lived token
    const longTokenRes = await axios.get(`${GRAPH_API}/oauth/access_token`, {
      params: {
        grant_type: 'fb_exchange_token',
        client_id: INSTAGRAM_APP_ID,
        client_secret: INSTAGRAM_APP_SECRET,
        fb_exchange_token: shortToken
      }
    });

    const userAccessToken = longTokenRes.data.access_token;
    const userTokenExpiresIn = longTokenRes.data.expires_in; // seconds, from long-lived token exchange
    const appAccessToken = `${INSTAGRAM_APP_ID}|${INSTAGRAM_APP_SECRET}`;

    // Get Page ID & Access Token
    const pagesRes = await axios.get(`${GRAPH_API}/me/accounts`, {
      params: { access_token: userAccessToken }
    });

    const page = pagesRes.data?.data?.[0];

    if (!page) {
      // Fallback:
      // Sometimes Graph returns an empty /me/accounts data[] even when the token has
      // instagram_* granular scopes. In that case, take IG business id from granular_scopes
      // and save tokens so UI can mark Instagram connected.
      let tokenDebug: any = null;
      try {
        const tokenDebugRes = await axios.get(`${GRAPH_API}/debug_token`, {
          params: {
            input_token: userAccessToken,
            access_token: appAccessToken,
          },
        });
        tokenDebug = tokenDebugRes.data;
      } catch (e) {
        tokenDebug = { error: "debug_token failed", detail: String(e) };
      }

      const granularScopes: any[] = tokenDebug?.data?.granular_scopes || [];
      const preferredScopes = [
        "instagram_content_publish",
        "instagram_basic",
        "instagram_manage_comments",
        "instagram_manage_insights",
      ];

      const igBusinessId =
        granularScopes
          .filter((s) => preferredScopes.includes(s.scope))
          .flatMap((s) => s.target_ids || [])
          .map(String)[0] || null;

      let expiresAt: Date | null = null;
      if (typeof userTokenExpiresIn === "number" && userTokenExpiresIn > 0) {
        expiresAt = new Date(Date.now() + userTokenExpiresIn * 1000);
      }

      if (igBusinessId) {
        await saveInstagramTokens(
          userAccessToken,
          igBusinessId,
          undefined,
          expiresAt
        );

        const response = NextResponse.redirect(
          getAbsoluteUrl(req, "/admin/dashboard/instagram?success=true")
        );
        response.cookies.delete("oauthOrigin");
        return response;
      }

      return NextResponse.json(
        {
          error: "No pages found for user",
          pagesGraphResponse: pagesRes.data,
          userTokenDebug: tokenDebug,
        },
        { status: 400 }
      );
    }

  // 2. Get Instagram business account ID
  const igRes = await axios.get(`${GRAPH_API}/${page.id}`, {
      params: {
        fields: 'instagram_business_account',
        access_token: page.access_token
      }
    });

  const igData = await igRes.data;

  if (!igData.instagram_business_account?.id) {
    return NextResponse.json(
      { error: "Instagram business account not found" },
      { status: 400 }
    );
  }

  // Get page token expiry: debug_token (expires_at Unix; 0 = never). Fallback to long-lived user token expires_in.
  let expiresAt: Date | null = null;

  if (typeof userTokenExpiresIn === "number" && userTokenExpiresIn > 0) {
    expiresAt = new Date(Date.now() + userTokenExpiresIn * 1000);
  }

  try {
    const appAccessToken = `${INSTAGRAM_APP_ID}|${INSTAGRAM_APP_SECRET}`;
    const debugRes = await axios.get<{
      data?: { expires_at?: number; data_access_expires_at?: number };
    }>(`${GRAPH_API}/debug_token`, {
      params: {
        input_token: page.access_token,
        access_token: appAccessToken,
      },
    });
    const data = debugRes.data?.data;
    const exp = data?.expires_at;
    const dataAccessExp = data?.data_access_expires_at;
    if (typeof exp === "number" && exp > 0) {
      expiresAt = new Date(exp * 1000);
    } else if (typeof dataAccessExp === "number" && dataAccessExp > 0) {
      expiresAt = new Date(dataAccessExp * 1000);
    }
  } catch (err) {
    console.warn("Could not get Instagram token expiry from debug_token:", err);
  }

  await saveInstagramTokens(
    page.access_token,
    igData.instagram_business_account.id,
    undefined,
    expiresAt
  );

  const response = NextResponse.redirect(getAbsoluteUrl(req, "/admin/dashboard/instagram?success=true"))
  response.cookies.delete("oauthOrigin");
  return response;

  // return NextResponse.json({
  //   instagramBusinessId: igData.instagram_business_account.id,
  //   pageAccessToken: page.access_token,
  // });
}