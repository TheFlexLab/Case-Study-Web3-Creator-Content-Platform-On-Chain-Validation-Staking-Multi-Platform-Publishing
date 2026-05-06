import { NextRequest, NextResponse } from "next/server";

export const config = {
  matcher: ["/((?!_next/|_static/|_vercel|[\\w-]+\\.\\w+).*)"]
};

export default async function middleware(req: NextRequest) {
  const url = new URL(req.url);
  const hostname = req.headers.get("host") || "";

  const allowedDomains = [
    "localhost:3000",
    "admin.localhost:3000",
    "user.localhost:3000",
    "main.d2v1jsukdolwpu.amplifyapp.com",
    "admin.main.d2v1jsukdolwpu.amplifyapp.com",
    "user.main.d2v1jsukdolwpu.amplifyapp.com",
    "xvalid.io",
    "www.xvalid.io",
    "development.xvalid.io",
    "admin.xvalid.io",
    "user.xvalid.io"
  ];
  const isAllowedDomain = allowedDomains.includes(hostname);

  // Handle CORS preflight requests for API routes
  if (req.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
    const response = new NextResponse(null, { status: 204 });
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    response.headers.set("Access-Control-Max-Age", "86400");
    return response;
  }

  // Add CORS headers to API responses
  if (url.pathname.startsWith("/api/")) {
    const response = NextResponse.next();
    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    return response;
  }

  // If not an allowed domain, block access
  if (!isAllowedDomain) {
    return new Response(null, { status: 403 });
  }

  // Get subdomain (if any)
  const subdomain = hostname.split(".")[0];

  if (subdomain === "admin") {
    if (url.pathname === "/") {
      return NextResponse.rewrite(new URL("/admin/dashboard", req.url));
    }

    if (url.pathname === "/contents") {
      return NextResponse.rewrite(new URL("/admin/dashboard/contents", req.url));
    }

    if (url.pathname === "/youtube") {
      return NextResponse.rewrite(new URL("/admin/dashboard/youtube", req.url));
    }

    if (url.pathname === "/tiktok") {
      return NextResponse.rewrite(new URL("/admin/dashboard/tiktok", req.url));
    }

    if (url.pathname === "/instagram") {
      return NextResponse.rewrite(new URL("/admin/dashboard/instagram", req.url));
    }

    if (url.pathname.startsWith("/admin/dashboard")) {
      return NextResponse.next();
    }

    return NextResponse.next();
  }

  if (subdomain === "user") {
    if (url.pathname === "/") {
      return NextResponse.rewrite(new URL("/user/dashboard", req.url));
    }
    if (url.pathname === "/contents") {
      return NextResponse.rewrite(new URL("/user/dashboard/contents", req.url));
    }
    if (url.pathname === "/youtube") {
      return NextResponse.rewrite(new URL("/user/dashboard/youtube", req.url));
    }
    if (url.pathname === "/tiktok") {
      return NextResponse.rewrite(new URL("/user/dashboard/tiktok", req.url));
    }
    if (url.pathname === "/instagram") {
      return NextResponse.rewrite(new URL("/user/dashboard/instagram", req.url));
    }
    return NextResponse.next();
  }

  if (url.pathname === "/") {
    return NextResponse.rewrite(new URL("/home/dashboard/contents", req.url));
  }

  if (url.pathname === "/feed") {
    return NextResponse.rewrite(new URL("/", req.url));
  }

  return NextResponse.next();
}
