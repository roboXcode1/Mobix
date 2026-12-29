"use client";
import type { Product } from "@/business/models";
import { productService } from "@/business/services/catalogService";
import { useLoad } from "./hooks";

/** Products by id, for showing pictures beside cart and order lines. Empty until loaded or if loading fails. */
export function useProductsById(): Record<number, Product | undefined> {
  const { data } = useLoad(() => productService.find());
  return Object.fromEntries((data ?? []).map((p) => [p.id, p]));
}
