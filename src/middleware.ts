import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

const ADMIN_ONLY_PREFIXES = [
  "/configuracoes",
  "/api/users",
  "/api/settings",
  "/api/nuvemshop/oauth",
  "/api/nuvemshop/connection"
];

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = req.nextauth.token?.role;

    const requiresAdmin = ADMIN_ONLY_PREFIXES.some((prefix) => pathname.startsWith(prefix));
    if (requiresAdmin && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    pages: {
      signIn: "/login"
    }
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/estoque/:path*",
    "/fotos/:path*",
    "/historico/:path*",
    "/alertas/:path*",
    "/configuracoes/:path*",
    "/api/import/:path*",
    "/api/nuvemshop/:path*",
    "/api/alerts/:path*",
    "/api/users/:path*",
    "/api/settings/:path*"
  ]
};
