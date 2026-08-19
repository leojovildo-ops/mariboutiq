"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function SyncFrequencyCard({
  initial
}: {
  initial: { autoSyncEnabled: boolean; autoSyncFrequencyMinutes: number };
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.autoSyncEnabled);
  const [minutes, setMinutes] = useState(initial.autoSyncFrequencyMinutes);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoSyncEnabled: enabled, autoSyncFrequencyMinutes: minutes })
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Falha ao salvar.");
      setSaved(true);
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Sincronização automática" subtitle="Frequência de checagem de estoque e fotos" />
      <div className="space-y-4 px-6 py-5">
        <label className="flex items-center gap-3 text-sm text-ink">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Ativar sincronização automática
        </label>

        <div className="flex items-center gap-3">
          <label htmlFor="minutes" className="text-sm text-ink-muted">
            Rodar a cada
          </label>
          <input
            id="minutes"
            type="number"
            min={5}
            max={1440}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            disabled={!enabled}
            className="w-24 rounded-md border border-cream-400 bg-cream-100 px-3 py-1.5 text-sm text-ink outline-none focus:border-coral disabled:bg-cream-300"
          />
          <span className="text-sm text-ink-muted">minutos</span>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
          {saved && <span className="text-xs font-medium text-success-text">Configuração salva.</span>}
        </div>
      </div>
    </Card>
  );
}
