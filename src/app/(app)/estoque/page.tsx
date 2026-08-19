import { getStockComparison, getNotActivatedPhysicalItems } from "@/lib/nuvemshop/sync";
import { StockSyncClient } from "@/components/stock/StockSyncClient";
import { FileImportButton } from "@/components/import/FileImportButton";
import { RefreshCacheButton } from "@/components/nuvemshop/RefreshCacheButton";

export default async function EstoquePage() {
  const [comparison, notActivatedRaw] = await Promise.all([
    getStockComparison(),
    getNotActivatedPhysicalItems()
  ]);

  const notActivated = notActivatedRaw.map((item) => ({
    sku: item.sku,
    productName: item.productName,
    quantity: item.quantity,
    category: item.category,
    classification: item.classification,
    color: item.color,
    size: item.size,
    updatedAt: item.updatedAt.toISOString()
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-[28px] font-medium text-ink">Sincronização de Estoque</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">
            Estoque físico (SISloja) comparado ao estoque exibido no site (Nuvemshop), só para produtos
            ativos com categoria e classificação preenchidas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <FileImportButton endpoint="/api/import/stock" label="Importar planilha de estoque" />
          <RefreshCacheButton />
        </div>
      </div>

      <StockSyncClient comparison={comparison} notActivated={notActivated} />
    </div>
  );
}
