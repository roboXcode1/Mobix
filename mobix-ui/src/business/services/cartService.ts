import { branchRepository } from "@/data/repositories/organisationRepository";
import { cartRepository, orderRepository } from "@/data/repositories/salesRepository";
import { stockRepository } from "@/data/repositories/stockRepository";
import type { Branch, Cart, LineItem, ProductVariant } from "../models";
import { variantLabel } from "../format";
import { requireQuantity, RuleError } from "../rules";

export interface BranchOption { branch: Branch; missing: string[] }
export interface CartView { cart: Cart; branches: BranchOption[]; maxByVariant: Record<number, number> }

export const cartService = {
  count: async () => (await cartRepository.get()).items.reduce((sum, item) => sum + item.quantity, 0),

  /** The cart, plus which branches can supply everything in it. An order ships from one branch. */
  async view(): Promise<CartView> {
    const [cart, branches] = await Promise.all([cartRepository.get(), branchRepository.list()]);
    // Stock is listed per product and covers all its variants, so ask once for each product.
    const productIds = [...new Set(cart.items.map((item) => item.productId))];
    const stocks = (await Promise.all(productIds.map((id) => stockRepository.byProduct(id)))).flat();
    const inBranch = (branchId: number, variantId: number) =>
      stocks.find((s) => s.branchId === branchId && s.productVariantId === variantId)?.quantity ?? 0;

    return {
      cart,
      branches: branches
        .map((branch) => ({
          branch,
          missing: cart.items.filter((i) => inBranch(branch.id, i.productVariantId) < i.quantity).map((i) => `${i.productName ?? "Item"} (${variantLabel(i)})`),
        }))
        .sort((a, b) => a.missing.length - b.missing.length),
      maxByVariant: Object.fromEntries(
        cart.items.map((i) => [i.productVariantId, Math.max(0, ...branches.map((b) => inBranch(b.id, i.productVariantId)))]),
      ),
    };
  },

  async add(variant: ProductVariant, quantity: number) {
    const [cart, stocks] = await Promise.all([cartRepository.get(), stockRepository.byProduct(variant.productId)]);
    const max = Math.max(0, ...stocks.filter((s) => s.productVariantId === variant.id).map((s) => s.quantity));
    const already = cart.items.find((i) => i.productVariantId === variant.id)?.quantity ?? 0;
    requireQuantity(quantity, max);
    if (already + quantity > max)
      throw new RuleError(`You already have ${already} in your cart, and one branch can supply at most ${max}.`);
    await cartRepository.addItem(variant.id, quantity);
  },

  async setQuantity(item: LineItem, quantity: number, max: number) {
    requireQuantity(quantity, max);
    await cartRepository.updateItem(item.id, quantity);
  },

  remove: (itemId: number) => cartRepository.removeItem(itemId),
  clear: () => cartRepository.clear(),

  async checkout(branchId: number, address: string) {
    if (!branchId) throw new RuleError("Choose a branch to order from.");
    if (!address.trim()) throw new RuleError("Enter a shipping address.");
    return orderRepository.checkout(branchId, address);
  },
};
