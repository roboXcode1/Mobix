import { brandRepository, categoryRepository, productRepository, variantRepository } from "@/data/repositories/catalogRepository";
import type { ProductInput, VariantInput } from "../models";
import { LIMITS, requireId, RuleError } from "../rules";

const named = (repository: typeof brandRepository) => ({
  // The search endpoint rejects an empty keyword, so fall back to the full list.
  find: (keyword = "") => (keyword.trim() ? repository.search(keyword.trim()) : repository.list()),
  save: async (id: number | null, name: string) => {
    if (id === null) await repository.create(name);
    else await repository.update(id, name);
  },
  remove: (id: number) => repository.remove(id),
});

export const brandService = named(brandRepository);
export const categoryService = named(categoryRepository);

function checkImage({ imageUrl }: ProductInput) {
  if (imageUrl && !/^https?:\/\//i.test(imageUrl)) throw new RuleError("The image link must start with http:// or https://.");
}
function checkPrice({ price }: VariantInput) {
  if (!(price > 0) || price > LIMITS.price) throw new RuleError("Enter a price greater than zero.");
}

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

  /** A new product is created together with its first variant. */
  async create(input: ProductInput, variant: VariantInput) {
    checkImage(input);
    checkPrice(variant);
    await productRepository.create({ ...input, variants: [variant] });
  },

  async update(id: number, input: ProductInput) {
    checkImage(input);
    await productRepository.update(id, input);
  },

  remove: (id: number) => productRepository.remove(id),
};

export const variantService = {
  async save(productId: number, id: number | null, input: VariantInput) {
    checkPrice(input);
    if (id === null) await variantRepository.create(productId, input);
    else await variantRepository.update(id, input);
  },

  remove: (id: number) => variantRepository.remove(id),
};
