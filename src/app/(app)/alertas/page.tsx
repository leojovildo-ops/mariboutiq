import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AlertsList } from "@/components/alerts/AlertsList";

export default async function AlertasPage() {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user.role === "ADMIN";

  const alerts = await prisma.alert.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { resolvedBy: { select: { name: true } } }
  });

  const serialized = alerts.map((a) => ({
    id: a.id,
    type: a.type,
    sku: a.sku,
    productName: a.productName,
    message: a.message,
    status: a.status,
    createdAt: a.createdAt.toISOString(),
    resolvedByName: a.resolvedBy?.name ?? null,
    resolvedAt: a.resolvedAt?.toISOString() ?? null
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-[28px] font-medium text-ink">Alertas</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Itens que falharam na sincronização automática e aguardam aprovação manual
          {!isAdmin && " — apenas um Administrador pode aprovar ou dispensar"}.
        </p>
      </div>

      <AlertsList alerts={serialized} isAdmin={isAdmin} />
    </div>
  );
}
