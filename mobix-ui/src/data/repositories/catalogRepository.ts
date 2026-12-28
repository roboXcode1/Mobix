import { http } from "../http";
import type { NamedItem, Product, ProductInput } from "../types";

const named = (path: string) => ({
  list: () => http.get<NamedItem[]>(path),
  search: (keyword: string) => http.get<NamedItem[]>(`${path}/search?keyword=${encodeURIComponent(keyword)}`),
  create: (name: string) => http.post<NamedItem>(path, { name }),
  update: (id: number, name: string) => http.patch(`${path}/${id}`, { name }),
  remove: (id: number) => http.delete(`${path}/${id}`),
});

export const brandRepository = named("/PhoneBrand");
export const categoryRepository = named("/Category");

export const productRepository = {
  list: () => http.get<Product[]>("/Product"),
  get: (id: number) => http.get<Product>(`/Product/${id}`),
  search: (query: URLSearchParams) => http.get<Product[]>(`/Product/search?${query}`),
  create: (input: ProductInput) => http.post<Product>("/Product", input),
  update: (id: number, input: ProductInput) => http.patch(`/Product/${id}`, input),
  remove: (id: number) => http.delete(`/Product/${id}`),
};
