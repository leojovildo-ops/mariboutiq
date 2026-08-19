import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Dados inválidos", details: error.flatten() }, { status: 400 });
  }

  const status = (error as { status?: number })?.status ?? 500;
  const message = error instanceof Error ? error.message : "Erro inesperado";
  if (status === 500) {
    console.error(error);
  }
  return NextResponse.json({ error: message }, { status });
}
