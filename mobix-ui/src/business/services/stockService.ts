import { stockRepository } from "@/data/repositories/stockRepository";
import type { Stock } from "../models";
import { LIMITS, LOW_STOCK, requireQuantity } from "../rules";

export const stockService = {
  myBranch: (onlyLow = false) => (onlyLow ? stockRepository.low(LOW_STOCK) : stockRepository.myBranch()),
  byProduct: (productId: number) => stockRepository.byProduct(productId),

  async add(productId: number, quantity: number) {
    const current = (await stockRepository.myBranch()).find((s) => s.productId === productId)?.quantity ?? 0;
    requireQuantity(quantity, LIMITS.stock - current);
    await stockRepository.add(productId, quantity);
  },

  async setQuantity(stock: Stock, quantity: number) {
    requireQuantity(quantity, LIMITS.stock, 0);
    await stockRepository.setQuantity(stock.id, quantity);
  },
};
