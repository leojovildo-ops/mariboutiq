// Camada de importação desacoplada.
//
// Hoje a única fonte de dados do estoque físico é uma planilha (CSV/Excel)
// importada manualmente, porque a API do SISloja ainda não foi confirmada
// com o suporte deles. As telas e o service de importação (importService.ts)
// só conhecem as interfaces abaixo — quando a API do SISloja estiver
// disponível, basta criar uma nova classe implementando `StockDataSource` /
// `PhotoDataSource` (ex.: SislojaApiStockSource) e trocar a fonte usada no
// importService, sem alterar banco, telas ou o restante do sistema.

export interface StockSourceRow {
  sku: string;
  productName: string;
  quantity: number;
  category?: string;
  classification?: string;
  color?: string;
  size?: string;
}

export interface PhotoSourceRow {
  sku: string;
  photoUrl: string;
}

export interface ImportContext {
  file?: {
    buffer: Buffer;
    fileName: string;
  };
}

export interface ParsedImportResult<T> {
  rows: T[];
  errors: string[];
}

export interface StockDataSource {
  /** Identificador estável da origem: "manual-file" hoje, "sisloja-api" no futuro. */
  id: string;
  fetchStockRows(context: ImportContext): Promise<ParsedImportResult<StockSourceRow>>;
}

export interface PhotoDataSource {
  id: string;
  fetchPhotoRows(context: ImportContext): Promise<ParsedImportResult<PhotoSourceRow>>;
}
