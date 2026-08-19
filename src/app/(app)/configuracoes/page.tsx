import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveConnection } from "@/lib/nuvemshop/connection";
import { NuvemshopConnectionCard } from "@/components/settings/NuvemshopConnectionCard";
import { SyncFrequencyCard } from "@/components/settings/SyncFrequencyCard";
import { UsersManager } from "@/components/settings/UsersManager";

export default async function ConfiguracoesPage() {
  const session = await getServerSession(authOptions);
  if (session?.user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [connection, settings, users] = await Promise.all([
    getActiveConnection(),
    prisma.syncSettings.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } }),
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true, active: true }
    })
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-[28px] font-medium text-ink">Configurações</h1>
        <p className="mt-1 text-sm text-ink-muted">Credenciais, frequência de sincronização e usuários do sistema</p>
      </div>

      <Suspense fallback={null}>
        <NuvemshopConnectionCard
          connection={
            connection
              ? { connected: true, storeId: connection.storeId, connectedAt: connection.connectedAt.toISOString() }
              : { connected: false }
          }
        />
      </Suspense>
      <SyncFrequencyCard
        initial={{ autoSyncEnabled: settings.autoSyncEnabled, autoSyncFrequencyMinutes: settings.autoSyncFrequencyMinutes }}
      />
      <UsersManager users={users} currentUserId={session.user.id} />
    </div>
  );
}
