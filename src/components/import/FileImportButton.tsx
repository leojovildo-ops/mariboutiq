"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function FileImportButton({ endpoint, label }: { endpoint: string; label: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(endpoint, { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? "Falha ao importar arquivo.");

      const batch = data.batch as { successCount: number; errorCount: number };
      setFeedback({
        type: batch.errorCount > 0 ? "error" : "success",
        text: `${batch.successCount} linha(s) importada(s)${batch.errorCount > 0 ? `, ${batch.errorCount} com erro` : ""}.`
      });
      router.refresh();
    } catch (error) {
      setFeedback({ type: "error", text: error instanceof Error ? error.message : "Erro ao importar." });
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button variant="secondary" disabled={loading} onClick={() => inputRef.current?.click()}>
        {loading ? "Importando..." : label}
      </Button>
      {feedback && (
        <span className={`text-xs font-medium ${feedback.type === "success" ? "text-success-text" : "text-danger-text"}`}>
          {feedback.text}
        </span>
      )}
    </div>
  );
}
