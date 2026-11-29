import { NextResponse, type NextRequest } from "next/server";
import { verifySessionToken } from "./lib/auth";
import { CONFIG } from "./lib/config";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  // Public routes that happen to share prefixes
  if (pathname === "/officer/login") {
    return NextResponse.next();
  }
  if (pathname === "/api/complaints" && method === "POST") {
    return NextResponse.next();
  }

  const token = request.cookies.get(CONFIG.AUTH_COOKIE_NAME)?.value;
  const secret = process.env.OFFICER_PASSCODE?.trim();
  const isAuthed = await verifySessionToken(token, secret);

  if (isAuthed) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/officer/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/officer/:path*",
    "/api/complaints",
    "/api/alerts/:path*",
    "/api/simulate/:path*",
  ],
};
