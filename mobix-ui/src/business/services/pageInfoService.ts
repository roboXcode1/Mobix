import { serverGet } from "@/data/serverHttp";
import type { Branch, Product } from "../models";

const read = <T,>(path: string, id: string) => (/^[1-9]\d*$/.test(id) ? serverGet<T>(`${path}/${id}`) : null);

/** Titles and descriptions for pages about one record. Used on the server only. */
export const pageInfoService = {
  async product(id: string) {
    const product = await read<Product>("/Product", id);
    if (!product) return { title: "Product" };
    const text = product.description?.replace(/\s+/g, " ").trim();
    return { title: product.name, description: text ? text.slice(0, 155) : `See the price of ${product.name} and which Mobix branches have it.` };
  },
  async branch(id: string) {
    const branch = await read<Branch>("/Branch", id);
    if (!branch) return { title: "Branch" };
    return { title: branch.name, description: `Address, phone number and products available at ${branch.name}, ${branch.address}.` };
  },
};
