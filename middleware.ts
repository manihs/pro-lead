import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Force password reset before accessing anything else
    if (token?.mustResetPassword && pathname !== "/change-password") {
      return NextResponse.redirect(new URL("/change-password", req.url));
    }

    // Admin-only routes
    const adminOnly = ["/settings/team", "/settings/email", "/api/team"];
    if (adminOnly.some((p) => pathname.startsWith(p)) && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // Settings routes: ADMIN only (sources, statuses, products, labels, scoring, notifications)
    if (pathname.startsWith("/settings") && !pathname.startsWith("/settings/team") && token?.role === "SALES") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

export const config = {
  matcher: [
    "/((?!login|forgot-password|reset-password|api/auth|_next|favicon.ico).*)",
  ],
};
