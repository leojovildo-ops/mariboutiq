// Formatos crus retornados pela API REST da Nuvemshop (Tiendanube).
// Referência: dev.nuvemshop.com.br

export interface NuvemshopApiVariant {
  id: number;
  product_id: number;
  sku: string | null;
  stock: number | null;
  stock_management: boolean;
  /// Um valor por atributo do produto (mesma ordem de product.attributes).
  /// Ex.: produto com attributes ["Cor","Tamanho"] -> values [{pt:"Preto"},{pt:"M"}].
  /// Muitas lojas usam um único atributo livre (ex.: attributes ["Tamanho"],
  /// values [{pt:"G azul"}]), então não dá pra assumir que cada posição é sempre cor/tamanho.
  values?: NuvemshopMultiLangText[];
}

export interface NuvemshopApiImage {
  id: number;
  src: string;
  position: number;
}

interface NuvemshopMultiLangText {
  [locale: string]: string;
}

export interface NuvemshopApiProduct {
  id: number;
  name: NuvemshopMultiLangText | string;
  published: boolean;
  categories: { id: number; name: NuvemshopMultiLangText | string }[];
  /// Nomes dos atributos de variação do produto, na mesma ordem dos "values" de cada variante.
  attributes?: NuvemshopMultiLangText[];
  variants: NuvemshopApiVariant[];
  images: NuvemshopApiImage[];
  // Nuvemshop não tem um campo nativo "classificação"; nesta integração usamos
  // a primeira categoria como "categoria" e uma tag específica como "classificação".
  tags?: string;
}

export interface NuvemshopTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  user_id: number;
}
