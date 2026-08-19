import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import Link from "next/link";

const TYPE_LABEL: Record<string, string> = { STOCK: "Estoque", PHOTO: "Foto" };
const SCOPE_LABEL: Record<string, string> = { SINGLE: "Individual", BATCH: "Lote", AUTO: "Automático" };

export default async function HistoricoPage({
  searchParams
}: {
  searchParams: { tipo?: string; status?: string };
}) {
  const where = {
    ...(searchParams.tipo ? { type: searchParams.tipo as "STOCK" | "PHOTO" } : {}),
    ...(searchParams.status ? { status: searchParams.status as "SUCCESS" | "ERROR" } : {})
  };

  const logs = await prisma.syncLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 150,
    include: { user: { select: { name: true } } }
  });

  const successCount = logs.filter((l) => l.status === "SUCCESS").length;
  const errorCount = logs.length - successCount;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-[28px] font-medium text-ink">Histórico e Logs</h1>
        <p className="mt-1 text-sm text-ink-muted">Registro de todas as sincronizações executadas</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Total de registros</p>
          <p className="mt-1.5 font-serif text-2xl text-ink">{logs.length}</p>
        </Card>
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Sucesso</p>
          <p className="mt-1.5 font-serif text-2xl text-success-text">{successCount}</p>
        </Card>
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Erro</p>
          <p className="mt-1.5 font-serif text-2xl text-danger-text">{errorCount}</p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-300 px-6 py-3.5">
          <h2 className="font-serif text-lg font-medium text-ink">Registros</h2>
          <div className="flex gap-2 text-xs">
            {[
              { label: "Todos", href: "/historico" },
              { label: "Estoque", href: "/historico?tipo=STOCK" },
              { label: "Fotos", href: "/historico?tipo=PHOTO" },
              { label: "Só erros", href: "/historico?status=ERROR" }
            ].map((f) => (
              <Link
                key={f.href}
                href={f.href}
                className="rounded-full border border-cream-400 px-3 py-1.5 font-medium text-ink-muted transition hover:border-coral hover:text-ink"
              >
                {f.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-cream-300">
                <th className="whitespace-nowrap px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Data/Hora
                </th>
                <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Usuário
                </th>
                <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Tipo
                </th>
                <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Escopo
                </th>
                <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Produto
                </th>
                <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Resultado
                </th>
                <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Detalhe
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-t border-cream-300">
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-ink-muted">
                    {format(log.createdAt, "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </td>
                  <td className="px-3.5 py-2.5 text-ink-muted">{log.user?.name ?? "Automático"}</td>
                  <td className="px-3.5 py-2.5 text-ink">{TYPE_LABEL[log.type]}</td>
                  <td className="px-3.5 py-2.5 text-ink-muted">{SCOPE_LABEL[log.scope]}</td>
                  <td className="px-3.5 py-2.5">
                    <p className="font-medium text-ink">{log.productName ?? "—"}</p>
                    {log.sku && <p className="text-xs text-ink-muted">SKU {log.sku}</p>}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <Badge tone={log.status === "SUCCESS" ? "success" : "danger"}>
                      {log.status === "SUCCESS" ? "Sucesso" : "Erro"}
                    </Badge>
                  </td>
                  <td className="max-w-xs px-3.5 py-2.5 text-xs text-ink-muted">
                    {log.errorDetail ? <span title={log.errorDetail}>{log.errorDetail.slice(0, 80)}</span> : log.message}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-ink-muted">
                    Nenhum registro encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
