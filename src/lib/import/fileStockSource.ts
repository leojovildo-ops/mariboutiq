import type { ImportContext, ParsedImportResult, StockDataSource, StockSourceRow } from "./types";
import { parseSpreadsheet, pickColumn } from "./parseSpreadsheet";

/**
 * Fonte de estoque físico via upload manual de planilha (CSV/Excel).
 * Colunas aceitas (qualquer uma das grafias por campo):
 *  - SKU: "sku", "codigo", "código"
 *  - Nome: "nome", "produto", "descricao", "descrição"
 *  - Quantidade: "quantidade", "estoque", "qtd", "saldo"
 *  - Categoria: "categoria"
 *  - Classificação: "classificacao", "classificação"
 *  - Cor (opcional): "cor", "color"
 *  - Tamanho (opcional): "tamanho", "tam", "talle", "size"
 */
export class FileStockSource implements StockDataSource {
  id = "manual-file";

  async fetchStockRows(context: ImportContext): Promise<ParsedImportResult<StockSourceRow>> {
    if (!context.file) {
      return { rows: [], errors: ["Nenhum arquivo enviado."] };
    }

    const rawRows = parseSpreadsheet(context.file.buffer, context.file.fileName);
    const rows: StockSourceRow[] = [];
    const errors: string[] = [];

    rawRows.forEach((raw, index) => {
      const line = index + 2; // +1 header, +1 index 0-based
      const sku = pickColumn(raw, ["sku", "codigo", "código"]);
      const productName = pickColumn(raw, ["nome", "produto", "descricao", "descrição"]);
      const quantityRaw = pickColumn(raw, ["quantidade", "estoque", "qtd", "saldo"]);
      const category = pickColumn(raw, ["categoria"]);
      const classification = pickColumn(raw, ["classificacao", "classificação"]);
      const color = pickColumn(raw, ["cor", "color"]);
      const size = pickColumn(raw, ["tamanho", "tam", "talle", "size"]);

      if (!sku) {
        errors.push(`Linha ${line}: SKU não encontrado.`);
        return;
      }
      if (!productName) {
        errors.push(`Linha ${line}: nome do produto não encontrado.`);
        return;
      }
      const quantity = Number(String(quantityRaw ?? "").replace(",", "."));
      if (quantityRaw === undefined || Number.isNaN(quantity)) {
        errors.push(`Linha ${line}: quantidade inválida ("${quantityRaw ?? ""}").`);
        return;
      }

      rows.push({ sku: sku.trim(), productName: productName.trim(), quantity, category, classification, color, size });
    });

    return { rows, errors };
  }
}
