import { http } from "../http";
import type { Stock } from "../types";

export const stockRepository = {
  myBranch: () => http.get<Stock[]>("/Stock"),
  low: (threshold: number) => http.get<Stock[]>(`/Stock/low-stock?threshold=${threshold}`),
  byProduct: (productId: number) => http.get<Stock[]>(`/Stock/product/${productId}`),
  add: (productVariantId: number, quantity: number) => http.post<Stock>("/Stock", { productVariantId, quantity }),
  setQuantity: (id: number, quantity: number) => http.patch(`/Stock/${id}`, { quantity }),
};
