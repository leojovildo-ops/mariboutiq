"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type AlertRow = {
  id: string;
  type: "STOCK_SYNC_FAILED" | "PHOTO_SYNC_FAILED";
  sku: string | null;
  productName: string | null;
  message: string;
  status: "PENDING" | "APPROVED" | "DISMISSED" | "RESOLVED";
  createdAt: string;
  resolvedByName: string | null;
  resolvedAt: string | null;
};

const STATUS_LABEL: Record<AlertRow["status"], string> = {
  PENDING: "Pendente",
  APPROVED: "Aprovado",
  DISMISSED: "Dispensado",
  RESOLVED: "Resolvido"
};

export function AlertsList({ alerts, isAdmin }: { alerts: AlertRow[]; isAdmin: boolean }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  const pending = alerts.filter((a) => a.status === "PENDING");
  const handled = alerts.filter((a) => a.status !== "PENDING");

  async function act(id: string, action: "approve" | "dismiss") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/alerts/${id}/${action}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha ao processar alerta.");
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro inesperado.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3">
        {pending.map((alert) => (
          <div
            key={alert.id}
            className="flex flex-wrap items-center gap-4 rounded-card border border-danger-border bg-danger-bg p-[18px]"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[15px] font-semibold text-ink">{alert.productName ?? "Produto não identificado"}</p>
                {alert.sku && <span className="text-xs text-ink-muted">SKU {alert.sku}</span>}
              </div>
              <p className="mt-1 text-[13px] text-danger-text">
                {alert.type === "STOCK_SYNC_FAILED" ? "Falha na sincronização de estoque" : "Falha na sincronização de foto"} —{" "}
                {alert.message}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {format(new Date(alert.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
              </p>
            </div>
            {isAdmin && (
              <div className="flex flex-shrink-0 items-center gap-2">
                <Button variant="secondary" disabled={busyId === alert.id} onClick={() => act(alert.id, "dismiss")}>
                  Descartar
                </Button>
                <Button variant="primary" disabled={busyId === alert.id} onClick={() => act(alert.id, "approve")}>
                  {busyId === alert.id ? "Processando..." : "Aprovar e sincronizar"}
                </Button>
              </div>
            )}
          </div>
        ))}
        {pending.length === 0 && (
          <Card className="p-12 text-center text-sm text-ink-muted">Nenhum alerta pendente no momento.</Card>
        )}
      </div>

      {handled.length > 0 && (
        <Card>
          <CardHeader title="Histórico de alertas" subtitle="Itens já tratados" />
          <div className="divide-y divide-cream-300">
            {handled.map((alert) => (
              <div key={alert.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-ink">{alert.productName ?? "Produto não identificado"}</p>
                    {alert.sku && <span className="text-xs text-ink-muted">SKU {alert.sku}</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {format(new Date(alert.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    {alert.resolvedByName && ` · tratado por ${alert.resolvedByName}`}
                  </p>
                </div>
                <Badge tone={alert.status === "RESOLVED" ? "success" : "neutral"}>{STATUS_LABEL[alert.status]}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
