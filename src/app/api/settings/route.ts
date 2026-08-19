import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiError";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await prisma.syncSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" }
    });
    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}

const updateSchema = z.object({
  autoSyncEnabled: z.boolean(),
  autoSyncFrequencyMinutes: z.number().int().min(5).max(1440)
});

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const data = updateSchema.parse(await request.json());

    const settings = await prisma.syncSettings.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data }
    });

    return NextResponse.json({ settings });
  } catch (error) {
    return handleApiError(error);
  }
}
