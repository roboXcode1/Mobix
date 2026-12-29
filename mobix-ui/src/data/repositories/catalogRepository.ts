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
  get: (id: number) => http.get<Product>(`/Product/${id}`),
  search: (query: URLSearchParams) => http.get<Product[]>(`/Product/search?${query}`),
  create: (input: NewProductInput) => http.post<Product>("/Product", input),
  update: (id: number, input: ProductInput) => http.patch(`/Product/${id}`, input),
  remove: (id: number) => http.delete(`/Product/${id}`),
};

export const variantRepository = {
  create: (productId: number, input: VariantInput) => http.post<ProductVariant>("/ProductVariant", { productId, ...input }),
  update: (id: number, input: VariantInput) => http.patch(`/ProductVariant/${id}`, input),
  remove: (id: number) => http.delete(`/ProductVariant/${id}`),
};
