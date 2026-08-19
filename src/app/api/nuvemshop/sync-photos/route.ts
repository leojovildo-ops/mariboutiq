import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/rbac";
import { forceSyncPhotos } from "@/lib/nuvemshop/sync";
import { handleApiError } from "@/lib/apiError";

const bodySchema = z.object({ skus: z.array(z.string().min(1)).min(1) });

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const { skus } = bodySchema.parse(await request.json());

    const outcomes = await forceSyncPhotos(skus, session.user.id);
    return NextResponse.json({ outcomes });
  } catch (error) {
    return handleApiError(error);
  }
}
