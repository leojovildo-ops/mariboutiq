"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

type PhotoRow = {
  sku: string;
  productName: string;
  physicalPhotoUrl: string;
  sitePhotoUrl: string | null;
  status: "MISSING" | "OUTDATED";
  nuvemshopProductId: string;
};

export function PhotoSyncClient({ rows }: { rows: PhotoRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [syncingSku, setSyncingSku] = useState<string | null>(null);
  const [syncingBatch, setSyncingBatch] = useState(false);
  const [results, setResults] = useState<Record<string, { success: boolean; message: string }>>({});

  const missingCount = rows.filter((r) => r.status === "MISSING").length;
  const outdatedCount = rows.filter((r) => r.status === "OUTDATED").length;

  function toggle(sku: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(sku) ? next.delete(sku) : next.add(sku);
      return next;
    });
  }

  async function runSync(skus: string[], single?: string) {
    if (skus.length === 0) return;
    single ? setSyncingSku(single) : setSyncingBatch(true);

    try {
      const res = await fetch("/api/nuvemshop/sync-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha ao reenviar foto(s).");

      const outcomeMap: Record<string, { success: boolean; message: string }> = {};
      for (const o of data.outcomes as { sku: string; success: boolean; message: string }[]) {
        outcomeMap[o.sku] = { success: o.success, message: o.message };
      }
      setResults((prev) => ({ ...prev, ...outcomeMap }));
      setSelected(new Set());
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro ao reenviar foto.");
    } finally {
      setSyncingSku(null);
      setSyncingBatch(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Total pendente</p>
          <p className="mt-1.5 font-serif text-2xl text-ink">{rows.length}</p>
        </Card>
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Sem foto no site</p>
          <p className="mt-1.5 font-serif text-2xl text-warning-text">{missingCount}</p>
        </Card>
        <Card className="p-[18px]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Desatualizadas</p>
          <p className="mt-1.5 font-serif text-2xl text-danger-text">{outdatedCount}</p>
        </Card>
      </div>

      {rows.length === 0 ? (
        <Card className="p-12 text-center text-sm text-ink-muted">
          Nenhuma foto pendente. Todos os produtos ativos estão com foto em dia.
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-xs text-ink-muted">{selected.size} selecionado(s)</p>
            <Button variant="primary" disabled={selected.size === 0 || syncingBatch} onClick={() => runSync(Array.from(selected))}>
              Reenviar selecionadas
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => {
              const outcome = results[row.sku];
              return (
                <Card key={row.sku} className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-cream-300 px-4 py-2.5">
                    <input type="checkbox" checked={selected.has(row.sku)} onChange={() => toggle(row.sku)} />
                    <Badge tone={row.status === "MISSING" ? "warning" : "danger"}>
                      {row.status === "MISSING" ? "Sem foto no site" : "Foto desatualizada"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-cream-300">
                    <div className="flex flex-col items-center gap-1 p-3">
                      <span className="text-[11px] font-medium uppercase text-ink-muted">SISloja</span>
                      <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-md bg-cream-200">
                        <Image src={row.physicalPhotoUrl} alt={row.productName} fill sizes="200px" className="object-cover" unoptimized />
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 p-3">
                      <span className="text-[11px] font-medium uppercase text-ink-muted">Site</span>
                      <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-md bg-cream-200">
                        {row.sitePhotoUrl ? (
                          <div className="relative h-full w-full">
                            <Image src={row.sitePhotoUrl} alt={row.productName} fill sizes="200px" className="object-cover" unoptimized />
                          </div>
                        ) : (
                          <span className="text-xs text-ink-muted">Sem foto</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-cream-300 px-4 py-3">
                    <p className="text-sm font-medium text-ink">{row.productName}</p>
                    <p className="text-xs text-ink-muted">SKU {row.sku}</p>
                    {outcome && (
                      <p className={`mt-1 text-[11px] ${outcome.success ? "text-success-text" : "text-danger-text"}`}>{outcome.message}</p>
                    )}
                    <Button
                      variant="primary"
                      className="mt-3 w-full"
                      disabled={syncingSku === row.sku}
                      onClick={() => runSync([row.sku], row.sku)}
                    >
                      {syncingSku === row.sku ? "Reenviando..." : "Reenviar foto"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
