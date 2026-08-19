import { getPhotoSyncList } from "@/lib/nuvemshop/sync";
import { PhotoSyncClient } from "@/components/photos/PhotoSyncClient";
import { FileImportButton } from "@/components/import/FileImportButton";
import { RefreshCacheButton } from "@/components/nuvemshop/RefreshCacheButton";

export default async function FotosPage() {
  const rows = await getPhotoSyncList();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-[28px] font-medium text-ink">Sincronização de Fotos</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">
            Produtos ativos no site sem foto ou com foto desatualizada em relação ao estoque físico.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <FileImportButton endpoint="/api/import/photos" label="Importar planilha de fotos" />
          <RefreshCacheButton />
        </div>
      </div>

      <PhotoSyncClient rows={rows} />
    </div>
  );
}
