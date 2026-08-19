import { NextResponse } from "next/server";
import { requireSession } from "@/lib/rbac";
import { importPhotosFromFile } from "@/lib/import/importService";
import { handleApiError } from "@/lib/apiError";

export async function POST(request: Request) {
  try {
    const session = await requireSession();

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Envie um arquivo CSV ou Excel no campo 'file'." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const batch = await importPhotosFromFile({ file: { buffer, fileName: file.name } }, session.user.id);

    return NextResponse.json({ batch });
  } catch (error) {
    return handleApiError(error);
  }
}
