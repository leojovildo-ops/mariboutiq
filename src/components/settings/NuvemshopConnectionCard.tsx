"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const ERROR_LABEL: Record<string, string> = {
  codigo_ausente: "A Nuvemshop não retornou um código de autorização.",
  state_invalido: "Falha de segurança na validação do retorno da Nuvemshop. Tente novamente.",
  falha_conexao: "Não foi possível concluir a conexão com a Nuvemshop."
};

export function NuvemshopConnectionCard({
  connection
}: {
  connection: { connected: boolean; storeId?: string; connectedAt?: string } | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [disconnecting, setDisconnecting] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualStoreId, setManualStoreId] = useState("");
  const [manualToken, setManualToken] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const error = params.get("nuvemshop_error");
  const justConnected = params.get("nuvemshop_connected");

  async function handleDisconnect() {
    if (!confirm("Desconectar a loja da Nuvemshop? As sincronizações vão parar de funcionar até reconectar.")) return;
    setDisconnecting(true);
    try {
      await fetch("/api/nuvemshop/connection", { method: "DELETE" });
      router.refresh();
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleManualConnect(e: React.FormEvent) {
    e.preventDefault();
    setConnecting(true);
    setManualError(null);
    try {
      const res = await fetch("/api/nuvemshop/connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: manualStoreId.trim(), accessToken: manualToken.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha ao conectar.");
      setManualStoreId("");
      setManualToken("");
      setShowManualForm(false);
      router.refresh();
    } catch (err) {
      setManualError(err instanceof Error ? err.message : "Erro ao conectar.");
    } finally {
      setConnecting(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Conexão com a Nuvemshop" subtitle="API oficial (Tiendanube) — OAuth2 ou token de autenticação manual" />
      <div className="space-y-4 px-6 py-5">
        {error && (
          <p className="rounded-md bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text">
            {ERROR_LABEL[error] ?? "Falha ao conectar com a Nuvemshop."}
          </p>
        )}
        {justConnected && (
          <p className="rounded-md bg-success-bg px-3.5 py-2.5 text-sm text-success-text">Loja conectada com sucesso.</p>
        )}

        {connection?.connected ? (
          <div className="flex items-center justify-between">
            <div>
              <Badge tone="success">Conectado</Badge>
              <p className="mt-2 text-sm text-ink-muted">Loja ID: {connection.storeId}</p>
              {connection.connectedAt && (
                <p className="text-xs text-ink-muted">
                  Conectado em {format(new Date(connection.connectedAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                </p>
              )}
            </div>
            <Button variant="danger" disabled={disconnecting} onClick={handleDisconnect}>
              {disconnecting ? "Desconectando..." : "Desconectar"}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div>
                <Badge tone="neutral">Não conectado</Badge>
                <p className="mt-2 text-sm text-ink-muted">Conecte a loja para habilitar as sincronizações.</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => setShowManualForm((v) => !v)}>
                  {showManualForm ? "Cancelar" : "Conectar com token manual"}
                </Button>
                <a href="/api/nuvemshop/oauth/authorize">
                  <Button variant="primary">Conectar via OAuth</Button>
                </a>
              </div>
            </div>

            {showManualForm && (
              <form onSubmit={handleManualConnect} className="grid grid-cols-1 gap-3 rounded-md bg-cream-300 p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-muted">Loja (Store ID)</label>
                  <input
                    required
                    value={manualStoreId}
                    onChange={(e) => setManualStoreId(e.target.value)}
                    placeholder="4306859"
                    className="w-full rounded-md border border-cream-400 bg-cream-100 px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-muted">Access Token</label>
                  <input
                    required
                    type="password"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="Token de autenticação manual da Nuvemshop"
                    className="w-full rounded-md border border-cream-400 bg-cream-100 px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                  />
                </div>
                {manualError && <p className="text-sm text-danger-text sm:col-span-3">{manualError}</p>}
                <div className="sm:col-span-3">
                  <Button type="submit" disabled={connecting}>
                    {connecting ? "Conectando..." : "Salvar conexão"}
                  </Button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
