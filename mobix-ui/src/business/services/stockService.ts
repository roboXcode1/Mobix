import { stockRepository } from "@/data/repositories/stockRepository";
import type { Stock } from "../models";
import { LIMITS, LOW_STOCK, requireQuantity } from "../rules";
import { matches } from "../search";

/** Stock matched by name, model, SKU or version. */
export const searchStock = (stocks: Stock[], search: string) =>
  stocks.filter((s) => matches(search, s.productName, s.productModel, s.sku, s.color, s.ram, s.storage));

export const stockService = {
  myBranch: (onlyLow = false) => (onlyLow ? stockRepository.low(LOW_STOCK) : stockRepository.myBranch()),
  byProduct: (productId: number) => stockRepository.byProduct(productId),

  async add(variantId: number, quantity: number) {
    const current = (await stockRepository.myBranch()).find((s) => s.productVariantId === variantId)?.quantity ?? 0;
    requireQuantity(quantity, LIMITS.stock - current);
    await stockRepository.add(variantId, quantity);
  },

  async setQuantity(stock: Stock, quantity: number) {
    requireQuantity(quantity, LIMITS.stock, 0);
    await stockRepository.setQuantity(stock.id, quantity);
  },
};
