import { branchRepository } from "@/data/repositories/organisationRepository";
import { cartRepository, orderRepository } from "@/data/repositories/salesRepository";
import { stockRepository } from "@/data/repositories/stockRepository";
import type { Branch, Cart, LineItem, Product } from "../models";
import { requireQuantity, RuleError } from "../rules";

export interface BranchOption { branch: Branch; missing: string[] }
export interface CartView { cart: Cart; branches: BranchOption[]; maxByProduct: Record<number, number> }

export const cartService = {
  count: async () => (await cartRepository.get()).items.reduce((sum, item) => sum + item.quantity, 0),

  /** The cart, plus which branches can supply everything in it. An order ships from one branch. */
  async view(): Promise<CartView> {
    const [cart, branches] = await Promise.all([cartRepository.get(), branchRepository.list()]);
    const stocks = (await Promise.all(cart.items.map((item) => stockRepository.byProduct(item.productId)))).flat();
    const inBranch = (branchId: number, productId: number) =>
      stocks.find((s) => s.branchId === branchId && s.productId === productId)?.quantity ?? 0;

    return {
      cart,
      branches: branches
        .map((branch) => ({
          branch,
          missing: cart.items.filter((i) => inBranch(branch.id, i.productId) < i.quantity).map((i) => i.productName ?? "Item"),
        }))
        .sort((a, b) => a.missing.length - b.missing.length),
      maxByProduct: Object.fromEntries(
        cart.items.map((i) => [i.productId, Math.max(0, ...branches.map((b) => inBranch(b.id, i.productId)))]),
      ),
    };
  },

  async add(product: Product, quantity: number) {
    const [cart, stocks] = await Promise.all([cartRepository.get(), stockRepository.byProduct(product.id)]);
    const max = Math.max(0, ...stocks.map((s) => s.quantity));
    const already = cart.items.find((i) => i.productId === product.id)?.quantity ?? 0;
    requireQuantity(quantity, max);
    if (already + quantity > max)
      throw new RuleError(`You already have ${already} in your cart, and one branch can supply at most ${max}.`);
    await cartRepository.addItem(product.id, quantity);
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
