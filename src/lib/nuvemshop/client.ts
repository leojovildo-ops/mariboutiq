import type { NuvemshopApiProduct } from "./types";

const API_BASE = "https://api.nuvemshop.com.br/v1";

export class NuvemshopApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class NuvemshopClient {
  constructor(
    private readonly storeId: string,
    private readonly accessToken: string
  ) {}

  private get baseHeaders() {
    const userAgent = process.env.NUVEMSHOP_APP_USER_AGENT ?? "Mari Boutique Sync";
    return {
      Authorization: `Bearer ${this.accessToken}`,
      "User-Agent": userAgent
    };
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE}/${this.storeId}${path}`, {
      ...init,
      headers: {
        ...this.baseHeaders,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers
      },
      cache: "no-store"
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new NuvemshopApiError(response.status, `Nuvemshop API ${response.status}: ${body || response.statusText}`);
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  /** Busca todos os produtos da loja, paginando automaticamente. */
  async listAllProducts(): Promise<NuvemshopApiProduct[]> {
    const perPage = 200;
    let page = 1;
    const all: NuvemshopApiProduct[] = [];

    while (true) {
      const products = await this.request<NuvemshopApiProduct[]>(
        `/products?page=${page}&per_page=${perPage}`
      );
      all.push(...products);
      if (products.length < perPage) break;
      page += 1;
    }

    return all;
  }

  async getProduct(productId: string | number): Promise<NuvemshopApiProduct> {
    return this.request<NuvemshopApiProduct>(`/products/${productId}`);
  }

  /** Atualiza o estoque de uma variante específica (produto precisa ter stock_management ativo). */
  async updateVariantStock(productId: string | number, variantId: string | number, stock: number): Promise<void> {
    await this.request(`/products/${productId}/variants/${variantId}`, {
      method: "PUT",
      body: JSON.stringify({ stock })
    });
  }

  /** Envia uma nova foto para o produto a partir de uma URL pública. */
  async addProductImageFromUrl(productId: string | number, src: string): Promise<{ id: number; src: string }> {
    return this.request(`/products/${productId}/images`, {
      method: "POST",
      body: JSON.stringify({ src })
    });
  }

  async deleteProductImage(productId: string | number, imageId: string | number): Promise<void> {
    await this.request(`/products/${productId}/images/${imageId}`, { method: "DELETE" });
  }
}
