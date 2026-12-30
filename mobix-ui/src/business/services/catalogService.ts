import { ApiError } from "@/data/http";
import { brandRepository, categoryRepository, productRepository, variantRepository } from "@/data/repositories/catalogRepository";
import { variantLabel } from "../format";
import type { Product, ProductInput, VariantInput } from "../models";
import { imageProblem, isImageAddress, LIMITS, requireId, RuleError, stockLevel, type StockLevel } from "../rules";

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
  if (imageUrl && !isImageAddress(imageUrl)) throw new RuleError("The image link must start with http:// or https://.");
}
function checkPrice({ price }: VariantInput) {
  if (!(price > 0) || price > LIMITS.price) throw new RuleError("Enter a price greater than zero.");
}

export interface ProductFilter { keyword?: string; brandId?: string; categoryId?: string }

// "laptops" should find "Laptop", so a plural s is ignored.
const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));

/**
 * Narrows an already loaded product list. The API's own search only reads name and model;
 * shoppers also search by brand and by kind of product.
 */
export function filterProducts(products: Product[], { keyword = "", brandId, categoryId }: ProductFilter) {
  const wanted = words(keyword);
  return products.filter((p) => {
    if (brandId && String(p.brandId) !== brandId) return false;
    if (categoryId && String(p.categoryId) !== categoryId) return false;
    const text = `${p.name} ${p.model} ${p.brandName ?? ""} ${p.categoryName ?? ""}`.toLowerCase();
    return wanted.every((w) => text.includes(w));
  });
}

/** Products a branch has on the shelf. The product list already carries each version's stock per branch. */
export const productsInBranch = (products: Product[], branchId: number) =>
  products.filter((p) => p.variants.some((v) => v.stocks.some((s) => s.branchId === branchId && s.quantity > 0)));

/** A product sold in one version only, saved by the API as "Default". There is nothing to choose. */
export const hasOnlyDefaultVariant = ({ variants }: Product) =>
  variants.length === 1 && variantLabel(variants[0]).toLowerCase() === "default";

const byName = (a: Product, b: Product) => a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true });
export const PRODUCT_SORTS = {
  newest: { label: "Newest first", compare: (a: Product, b: Product) => b.id - a.id },
  name: { label: "Name: A to Z", compare: byName },
  "name-desc": { label: "Name: Z to A", compare: (a: Product, b: Product) => byName(b, a) },
  price: { label: "Price: low to high", compare: (a: Product, b: Product) => a.minPrice - b.minPrice },
  "price-desc": { label: "Price: high to low", compare: (a: Product, b: Product) => b.minPrice - a.minPrice },
  stock: { label: "Stock: low to high", compare: (a: Product, b: Product) => a.totalAvailableStock - b.totalAvailableStock },
  "stock-desc": { label: "Stock: high to low", compare: (a: Product, b: Product) => b.totalAvailableStock - a.totalAvailableStock },
};
export type ProductSort = keyof typeof PRODUCT_SORTS;
export interface StaffProductQuery { search: string; brandId: string; categoryId: string; stock: StockLevel | ""; sort: ProductSort }

/** The staff product list: searched by name, model or SKU, then filtered and sorted. */
export function queryProducts(products: Product[], { search, brandId, categoryId, stock, sort }: StaffProductQuery) {
  const wanted = search.toLowerCase().split(/\s+/).filter(Boolean);
  return products
    .filter((p) => {
      if (brandId && String(p.brandId) !== brandId) return false;
      if (categoryId && String(p.categoryId) !== categoryId) return false;
      if (stock && stockLevel(p.totalAvailableStock) !== stock) return false;
      const text = [p.name, p.model, ...p.variants.map((v) => v.sku)].join(" ").toLowerCase();
      return wanted.every((w) => text.includes(w));
    })
    .sort(PRODUCT_SORTS[sort].compare);
}

const plain = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();
/** Other products with the same brand and model. */
export const sameBrandAndModel = (products: Product[], brandId: number, model: string, exceptId?: number) =>
  plain(model) ? products.filter((p) => p.id !== exceptId && p.brandId === brandId && plain(p.model) === plain(model)) : [];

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

  /** Includes inactive products. For staff. */
  async findAll() {
    return (await productRepository.listAll()).sort(PRODUCT_SORTS.newest.compare);
  },

  /** Stores a picture and returns the address to save on the product. */
  async uploadImage(file: File) {
    const problem = imageProblem(file);
    if (problem) throw new RuleError(problem);
    return (await productRepository.uploadImage(file)).imageUrl;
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

  setActive: (id: number, isActive: boolean) => productRepository.setActive(id, isActive),

  /** Deletes the product, or returns why the API refuses because it's in use. */
  async remove(id: number): Promise<string | null> {
    try {
      await productRepository.remove(id);
      return null;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) return error.message;
      throw error;
    }
  },
};

export const variantService = {
  async save(productId: number, id: number | null, input: VariantInput) {
    checkPrice(input);
    if (id === null) await variantRepository.create(productId, input);
    else await variantRepository.update(id, input);
  },

  remove: (id: number) => variantRepository.remove(id),
};
