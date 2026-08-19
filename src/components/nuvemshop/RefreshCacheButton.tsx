"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function RefreshCacheButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/nuvemshop/products", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha ao buscar produtos na Nuvemshop.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button variant="secondary" onClick={handleClick} disabled={loading}>
        {loading ? "Buscando na Nuvemshop..." : "Atualizar dados da Nuvemshop"}
      </Button>
      {error && <span className="text-xs font-medium text-danger-text">{error}</span>}
    </div>
  );
}
