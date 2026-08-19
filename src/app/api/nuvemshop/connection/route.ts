import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/rbac";
import { getActiveConnection } from "@/lib/nuvemshop/connection";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiError";

const manualConnectionSchema = z.object({
  storeId: z.string().trim().min(1),
  accessToken: z.string().trim().min(1)
});

/** Conecta com um access token gerado manualmente no painel da Nuvemshop
 * (autenticação manual), sem passar pelo fluxo OAuth completo. */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const { storeId, accessToken } = manualConnectionSchema.parse(await request.json());

    await prisma.nuvemshopConnection.deleteMany({});
    await prisma.nuvemshopConnection.create({ data: { storeId, accessToken } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    await requireAdmin();
    const connection = await getActiveConnection();
    if (!connection) return NextResponse.json({ connected: false });

    return NextResponse.json({
      connected: true,
      storeId: connection.storeId,
      storeName: connection.storeName,
      connectedAt: connection.connectedAt
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    await requireAdmin();
    await prisma.nuvemshopConnection.deleteMany({});
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
