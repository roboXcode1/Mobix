import { http } from "../http";
import type { NamedItem, NewProductInput, Product, ProductInput, ProductVariant, VariantInput } from "../types";

const named = (path: string) => ({
  list: () => http.get<NamedItem[]>(path),
  search: (keyword: string) => http.get<NamedItem[]>(`${path}/search?keyword=${encodeURIComponent(keyword)}`),
  create: (name: string) => http.post<NamedItem>(path, { name }),
  update: (id: number, name: string) => http.patch(`${path}/${id}`, { name }),
  remove: (id: number) => http.delete(`${path}/${id}`),
});

export const brandRepository = named("/Brand");
export const categoryRepository = named("/Category");

export const productRepository = {
  list: () => http.get<Product[]>("/Product"),
  /** Staff only: the API ignores the flag for everyone else. */
  listAll: () => http.get<Product[]>("/Product?includeInactive=true"),
  get: (id: number) => http.get<Product>(`/Product/${id}`),
  search: (query: URLSearchParams) => http.get<Product[]>(`/Product/search?${query}`),
  create: (input: NewProductInput) => http.post<Product>("/Product", input),
  update: (id: number, input: ProductInput) => http.patch(`/Product/${id}`, input),
  setActive: (id: number, isActive: boolean) => http.patch(`/Product/${id}/active`, { isActive }),
  uploadImage: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return http.post<{ imageUrl: string }>("/Product/image", body);
  },
  remove: (id: number) => http.delete(`/Product/${id}`),
};

export const variantRepository = {
  create: (productId: number, input: VariantInput) => http.post<ProductVariant>("/ProductVariant", { productId, ...input }),
  update: (id: number, input: VariantInput) => http.patch(`/ProductVariant/${id}`, input),
  remove: (id: number) => http.delete(`/ProductVariant/${id}`),
};
