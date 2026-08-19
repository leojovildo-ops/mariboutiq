import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiError";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireAdmin();

    const alert = await prisma.alert.findUnique({ where: { id: params.id } });
    if (!alert) return NextResponse.json({ error: "Alerta não encontrado." }, { status: 404 });
    if (alert.status !== "PENDING") {
      return NextResponse.json({ error: "Este alerta já foi tratado." }, { status: 409 });
    }

    await prisma.alert.update({
      where: { id: alert.id },
      data: { status: "DISMISSED", resolvedById: session.user.id, resolvedAt: new Date() }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
