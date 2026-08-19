import { NextResponse } from "next/server";
import { requireSession } from "@/lib/rbac";
import { refreshNuvemshopCache } from "@/lib/nuvemshop/sync";
import { handleApiError } from "@/lib/apiError";

/** Atualiza o cache local de produtos/variantes buscando na API da Nuvemshop. */
export async function POST() {
  try {
    await requireSession();
    const result = await refreshNuvemshopCache();
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
