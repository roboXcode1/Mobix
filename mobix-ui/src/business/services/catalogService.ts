import { brandRepository, categoryRepository, productRepository } from "@/data/repositories/catalogRepository";
import { stockRepository } from "@/data/repositories/stockRepository";
import { removeRecord } from "../errors";
import type { ProductInput } from "../models";
import { LIMITS, requireId, RuleError } from "../rules";

const named = (repository: typeof brandRepository, what: string) => ({
  // The search endpoint rejects an empty keyword, so fall back to the full list.
  find: (keyword = "") => (keyword.trim() ? repository.search(keyword.trim()) : repository.list()),
  save: async (id: number | null, name: string) => {
    if (id === null) await repository.create(name);
    else await repository.update(id, name);
  },
  remove: (id: number) => removeRecord(repository.remove(id), what),
});

export const brandService = named(brandRepository, "brand");
export const categoryService = named(categoryRepository, "category");

export interface ProductFilter { keyword?: string; brandId?: string; categoryId?: string }

export const productService = {
  async get(id: number) {
    requireId(id, "Product");
    return productRepository.get(id);
  },

  async find(filter: ProductFilter = {}) {
    const query = new URLSearchParams();
    if (filter.keyword?.trim()) query.set("keyword", filter.keyword.trim());
    if (filter.brandId) query.set("brandId", filter.brandId);
    if (filter.categoryId) query.set("categoryId", filter.categoryId);
    const products = query.size ? await productRepository.search(query) : await productRepository.list();
    return products.sort((a, b) => b.id - a.id);
  },

  async save(id: number | null, input: ProductInput) {
    if (!(input.price > 0) || input.price > LIMITS.price) throw new RuleError("Enter a price greater than zero.");
    if (input.imageUrl && !/^https?:\/\//i.test(input.imageUrl)) throw new RuleError("The image link must start with http:// or https://.");
    if (id === null) await productRepository.create(input);
    else await productRepository.update(id, input);
  },

  async remove(id: number) {
    if ((await stockRepository.byProduct(id)).length)
      throw new RuleError("This product has stock records in one or more branches, so it can't be deleted.");
    await removeRecord(productRepository.remove(id), "product");
  },
};
