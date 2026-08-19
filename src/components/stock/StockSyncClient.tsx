"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

type StockRow = {
  sku: string;
  productName: string;
  category: string | null;
  classification: string | null;
  color: string | null;
  size: string | null;
  variation: string | null;
  physicalQuantity: number | null;
  siteQuantity: number;
  divergent: boolean;
  nuvemshopProductId: string;
  nuvemshopVariantId: string;
};

type NotActivatedRow = {
  sku: string;
  productName: string;
  quantity: number;
  category: string | null;
  classification: string | null;
  color: string | null;
  size: string | null;
  updatedAt: string;
};

const ALL = "__all__";

export function StockSyncClient({
  comparison,
  notActivated
}: {
  comparison: StockRow[];
  notActivated: NotActivatedRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"ativos" | "nao-ativados">("ativos");
  const [category, setCategory] = useState(ALL);
  const [classification, setClassification] = useState(ALL);
  const [status, setStatus] = useState<"all" | "divergent" | "ok">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [syncing, setSyncing] = useState(false);
  const [results, setResults] = useState<Record<string, { success: boolean; message: string }>>({});

  const categories = useMemo(
    () => Array.from(new Set(comparison.map((r) => r.category).filter(Boolean))) as string[],
    [comparison]
  );
  const classifications = useMemo(
    () => Array.from(new Set(comparison.map((r) => r.classification).filter(Boolean))) as string[],
    [comparison]
  );

  const filtered = useMemo(() => {
    return comparison.filter((row) => {
      if (category !== ALL && row.category !== category) return false;
      if (classification !== ALL && row.classification !== classification) return false;
      if (status === "divergent" && !row.divergent) return false;
      if (status === "ok" && row.divergent) return false;
      return true;
    });
  }, [comparison, category, classification, status]);

  const divergentCount = comparison.filter((r) => r.divergent).length;
  const okCount = comparison.length - divergentCount;

  function toggleSelect(sku: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(sku) ? next.delete(sku) : next.add(sku);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelected((prev) => (prev.size === filtered.length ? new Set() : new Set(filtered.map((r) => r.sku))));
  }

  async function runSync(skus: string[]) {
    if (skus.length === 0) return;
    setSyncing(true);
    try {
      const res = await fetch("/api/nuvemshop/sync-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha ao sincronizar.");

      const outcomeMap: Record<string, { success: boolean; message: string }> = {};
      for (const o of data.outcomes as { sku: string; success: boolean; message: string }[]) {
        outcomeMap[o.sku] = { success: o.success, message: o.message };
      }
      setResults((prev) => ({ ...prev, ...outcomeMap }));
      setSelected(new Set());
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro ao sincronizar.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Total de produtos</p>
          <p className="mt-1.5 font-serif text-2xl text-ink">{comparison.length}</p>
        </Card>
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Divergentes</p>
          <p className="mt-1.5 font-serif text-2xl text-danger-text">{divergentCount}</p>
        </Card>
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">OK</p>
          <p className="mt-1.5 font-serif text-2xl text-success-text">{okCount}</p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-300 px-6 py-3.5">
          <div className="flex gap-1 rounded-md bg-cream-300 p-1">
            <button
              onClick={() => setTab("ativos")}
              className={`rounded px-3 py-1.5 text-sm font-medium transition ${
                tab === "ativos" ? "bg-cream-50 text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              Ativos no site ({comparison.length})
            </button>
            <button
              onClick={() => setTab("nao-ativados")}
              className={`rounded px-3 py-1.5 text-sm font-medium transition ${
                tab === "nao-ativados" ? "bg-cream-50 text-ink shadow-sm" : "text-ink-muted"
              }`}
            >
              Não ativados no site ({notActivated.length})
            </button>
          </div>

          {tab === "ativos" && (
            <div className="flex flex-wrap items-center gap-2">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="filter-select">
                <option value={ALL}>Todas as categorias</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select value={classification} onChange={(e) => setClassification(e.target.value)} className="filter-select">
                <option value={ALL}>Todas as classificações</option>
                {classifications.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="filter-select">
                <option value="all">Todos os status</option>
                <option value="divergent">Divergente</option>
                <option value="ok">OK</option>
              </select>
            </div>
          )}
        </div>

        {tab === "ativos" && (
          <>
            <div className="flex items-center justify-between px-6 py-3">
              <p className="text-xs text-ink-muted">{selected.size} selecionado(s)</p>
              <Button variant="primary" disabled={selected.size === 0 || syncing} onClick={() => runSync(Array.from(selected))}>
                Sincronizar selecionados ({selected.size})
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-[13px]">
                <thead>
                  <tr className="bg-cream-300">
                    <th className="w-9 px-3.5 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={filtered.length > 0 && selected.size === filtered.length}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Produto
                    </th>
                    <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Categoria
                    </th>
                    <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      SKU
                    </th>
                    <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Variação
                    </th>
                    <th className="px-3.5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      SISloja
                    </th>
                    <th className="px-3.5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Site
                    </th>
                    <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      Status
                    </th>
                    <th className="px-3.5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => {
                    const outcome = results[row.sku];
                    return (
                      <tr key={row.sku} className={`border-t border-cream-300 ${row.divergent ? "bg-cream-100" : ""}`}>
                        <td className="px-3.5 py-2.5">
                          <input type="checkbox" checked={selected.has(row.sku)} onChange={() => toggleSelect(row.sku)} />
                        </td>
                        <td className="px-3.5 py-2.5 font-medium text-ink">{row.productName}</td>
                        <td className="px-3.5 py-2.5 text-ink-muted">{row.category}</td>
                        <td className="px-3.5 py-2.5 font-mono text-xs text-ink-muted">{row.sku}</td>
                        <td className="px-3.5 py-2.5 text-ink-muted">{row.variation ?? "—"}</td>
                        <td className="px-3.5 py-2.5 text-right text-ink">{row.physicalQuantity ?? "—"}</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-ink">{row.siteQuantity}</td>
                        <td className="px-3.5 py-2.5">
                          {row.divergent ? <Badge tone="danger">Divergente</Badge> : <Badge tone="success">OK</Badge>}
                          {outcome && (
                            <p className={`mt-1 text-[11px] ${outcome.success ? "text-success-text" : "text-danger-text"}`}>
                              {outcome.message}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          {row.divergent && (
                            <Button variant="primary" disabled={syncing} onClick={() => runSync([row.sku])} className="whitespace-nowrap text-xs">
                              Forçar sync
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-6 py-10 text-center text-sm text-ink-muted">
                        Nenhum produto encontrado com os filtros atuais.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "nao-ativados" && (
          <div className="overflow-x-auto">
            <p className="px-6 py-3 text-xs text-ink-muted">
              Produtos do estoque físico que nunca foram ativados no site (ou estão sem categoria/classificação
              preenchida na Nuvemshop). Isso não é um erro — apenas não fazem parte da sincronização.
            </p>
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-cream-300">
                  <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Produto
                  </th>
                  <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Categoria (físico)
                  </th>
                  <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Classificação (físico)
                  </th>
                  <th className="px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Cor / Tamanho
                  </th>
                  <th className="px-3.5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    Quantidade
                  </th>
                  <th className="px-3.5 py-3" />
                </tr>
              </thead>
              <tbody>
                {notActivated.map((row) => (
                  <tr key={row.sku} className="border-t border-cream-300">
                    <td className="px-3.5 py-2.5">
                      <p className="font-medium text-ink">{row.productName}</p>
                      <p className="text-xs text-ink-muted">SKU {row.sku}</p>
                    </td>
                    <td className="px-3.5 py-2.5 text-ink-muted">{row.category ?? "—"}</td>
                    <td className="px-3.5 py-2.5 text-ink-muted">{row.classification ?? "—"}</td>
                    <td className="px-3.5 py-2.5 text-ink-muted">
                      {row.color || row.size ? [row.color, row.size].filter(Boolean).join(" / ") : "—"}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-medium text-ink">{row.quantity}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <Badge tone="neutral">Não ativado</Badge>
                    </td>
                  </tr>
                ))}
                {notActivated.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-ink-muted">
                      Todos os produtos do estoque físico estão ativados no site.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
