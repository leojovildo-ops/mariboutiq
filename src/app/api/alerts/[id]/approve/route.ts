import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { forceSyncStock, forceSyncPhotos } from "@/lib/nuvemshop/sync";
import { handleApiError } from "@/lib/apiError";

/** Admin aprova o item que falhou na sincronização automática, disparando uma nova tentativa. */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireAdmin();

    const alert = await prisma.alert.findUnique({ where: { id: params.id } });
    if (!alert) {
      return NextResponse.json({ error: "Alerta não encontrado." }, { status: 404 });
    }
    if (alert.status !== "PENDING") {
      return NextResponse.json({ error: "Este alerta já foi tratado." }, { status: 409 });
    }
    if (!alert.sku) {
      return NextResponse.json({ error: "Alerta sem SKU associado, não é possível reprocessar." }, { status: 400 });
    }

    await prisma.alert.update({
      where: { id: alert.id },
      data: { status: "APPROVED", resolvedById: session.user.id, resolvedAt: new Date() }
    });

    const outcomes =
      alert.type === "STOCK_SYNC_FAILED"
        ? await forceSyncStock([alert.sku], session.user.id)
        : await forceSyncPhotos([alert.sku], session.user.id);

    const outcome = outcomes[0];
    if (outcome?.success) {
      await prisma.alert.update({ where: { id: alert.id }, data: { status: "RESOLVED" } });
    }

    return NextResponse.json({ outcome });
  } catch (error) {
    return handleApiError(error);
  }
}
