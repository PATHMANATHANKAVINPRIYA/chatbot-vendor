import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "vendor_session";

export async function updateSession(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const signedIn = !!token;
  const path = request.nextUrl.pathname;

  if (!signedIn && (path === "/" || path.startsWith("/dashboard"))) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (signedIn && (path === "/" || path === "/login")) {
    return NextResponse.redirect(new URL("/dashboard/documents", request.url));
  }
  return NextResponse.next({ request });
}
