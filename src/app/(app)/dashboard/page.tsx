import { prisma } from "@/lib/prisma";
import { getStockComparison, getPhotoSyncList, getNotActivatedPhysicalItems } from "@/lib/nuvemshop/sync";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export default async function DashboardPage() {
  const [lastSync, stockComparison, photoPending, notActivated, activeAlerts] = await Promise.all([
    prisma.syncLog.findFirst({ orderBy: { createdAt: "desc" } }),
    getStockComparison(),
    getPhotoSyncList(),
    getNotActivatedPhysicalItems(),
    prisma.alert.count({ where: { status: "PENDING" } })
  ]);

  const stockDivergent = stockComparison.filter((r) => r.divergent).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-[28px] font-medium text-ink">Dashboard</h1>
        <p className="mt-1 text-sm text-ink-muted">Visão geral da integração SISloja → Nuvemshop</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Última sincronização"
          value={
            lastSync ? (lastSync.status === "SUCCESS" ? "Sucesso" : "Erro") : "—"
          }
          hint={lastSync ? formatDistanceToNow(lastSync.createdAt, { addSuffix: true, locale: ptBR }) : "nenhuma ainda"}
          tone="wine"
        />
        <StatCard
          label="Divergência de estoque"
          value={stockDivergent}
          hint="produtos ativos no site"
          tone="danger"
          href="/estoque"
        />
        <StatCard
          label="Fotos pendentes"
          value={photoPending.length}
          hint="produtos ativos sem foto atualizada"
          tone="warning"
          href="/fotos"
        />
        <StatCard
          label="Não ativados no site"
          value={notActivated.length}
          hint="do estoque físico"
          href="/estoque?aba=nao-ativados"
        />
        <StatCard
          label="Alertas ativos"
          value={activeAlerts}
          hint="aguardando aprovação manual"
          href="/alertas"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Maiores divergências de estoque" subtitle="Top 5 produtos ativos" />
          <div className="divide-y divide-cream-300">
            {stockComparison
              .filter((r) => r.divergent)
              .sort((a, b) => Math.abs(b.siteQuantity - (b.physicalQuantity ?? 0)) - Math.abs(a.siteQuantity - (a.physicalQuantity ?? 0)))
              .slice(0, 5)
              .map((row) => (
                <div key={row.sku} className="flex items-center justify-between px-6 py-3.5 text-sm">
                  <div>
                    <p className="font-medium text-ink">{row.productName}</p>
                    <p className="text-xs text-ink-muted">SKU {row.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-ink-muted">
                      SISloja <span className="font-semibold text-ink">{row.physicalQuantity ?? "—"}</span>
                    </p>
                    <p className="text-ink-muted">
                      Site <span className="font-semibold text-ink">{row.siteQuantity}</span>
                    </p>
                  </div>
                </div>
              ))}
            {stockDivergent === 0 && <p className="px-6 py-8 text-sm text-ink-muted">Nenhuma divergência encontrada.</p>}
          </div>
        </Card>

        <Card>
          <CardHeader title="Fotos pendentes recentes" subtitle="Produtos ativos sem foto atualizada" />
          <div className="divide-y divide-cream-300">
            {photoPending.slice(0, 5).map((row) => (
              <div key={row.sku} className="flex items-center justify-between px-6 py-3.5 text-sm">
                <div>
                  <p className="font-medium text-ink">{row.productName}</p>
                  <p className="text-xs text-ink-muted">SKU {row.sku}</p>
                </div>
                <Badge tone={row.status === "MISSING" ? "warning" : "danger"}>
                  {row.status === "MISSING" ? "Sem foto" : "Desatualizada"}
                </Badge>
              </div>
            ))}
            {photoPending.length === 0 && <p className="px-6 py-8 text-sm text-ink-muted">Nenhuma foto pendente.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
