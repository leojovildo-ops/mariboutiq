import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export type Role = "ADMIN" | "OPERATOR";

export async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new UnauthorizedError();
  }
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") {
    throw new ForbiddenError();
  }
  return session;
}

export class UnauthorizedError extends Error {
  status = 401;
  constructor() {
    super("Não autenticado");
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor() {
    super("Acesso restrito a administradores");
  }
}
