import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  const { pathname } = request.nextUrl;

  // If no session and trying to access a protected route
  if (!session) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const userRole = session.user.role;

  // Role-based protection
  if (pathname.startsWith("/admin") && userRole !== "superadmin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith("/inspector") && userRole !== "inspector" && userRole !== "superadmin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith("/club") && userRole !== "club" && userRole !== "superadmin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith("/federation") && userRole !== "federation" && userRole !== "superadmin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*", 
    "/federation/:path*", 
    "/inspector/:path*", 
    "/club/:path*", 
    "/player/:path*", 
    "/fan/:path*",
    "/marketplace/create",
    "/api/admin/:path*",
    "/api/inspector/:path*",
    "/api/club/:path*",
    "/api/federation/:path*",
    "/api/nfc-tags/:path*",
    "/api/users/:path*",
  ],
};
