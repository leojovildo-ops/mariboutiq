import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { requireAdmin } from "@/lib/rbac";
import { buildAuthorizationUrl } from "@/lib/nuvemshop/oauth";
import { handleApiError } from "@/lib/apiError";

export async function GET() {
  try {
    await requireAdmin();
    const state = randomBytes(16).toString("hex");
    const url = buildAuthorizationUrl(state);

    const response = NextResponse.redirect(url);
    response.cookies.set("nuvemshop_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/"
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
