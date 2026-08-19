import { NextResponse } from "next/server";
import { exchangeCodeForToken } from "@/lib/nuvemshop/oauth";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const cookieState = request.headers
      .get("cookie")
      ?.split("; ")
      .find((c) => c.startsWith("nuvemshop_oauth_state="))
      ?.split("=")[1];

    if (!code) {
      return NextResponse.redirect(new URL("/configuracoes?nuvemshop_error=codigo_ausente", request.url));
    }
    if (!state || state !== cookieState) {
      return NextResponse.redirect(new URL("/configuracoes?nuvemshop_error=state_invalido", request.url));
    }

    const token = await exchangeCodeForToken(code);

    await prisma.nuvemshopConnection.create({
      data: {
        storeId: String(token.user_id),
        accessToken: token.access_token,
        scope: token.scope
      }
    });

    const response = NextResponse.redirect(new URL("/configuracoes?nuvemshop_connected=1", request.url));
    response.cookies.delete("nuvemshop_oauth_state");
    return response;
  } catch {
    return NextResponse.redirect(new URL("/configuracoes?nuvemshop_error=falha_conexao", request.url));
  }
}
