"use client";
import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";
import type { NamedItem } from "@/business/models";
import { brandService, categoryService } from "@/business/services/catalogService";
import { useLoad, type Loaded } from "./hooks";

export interface CatalogMenu { categories: NamedItem[]; brands: NamedItem[] }
const CatalogContext = createContext<Loaded<CatalogMenu> | null>(null);

/** Categories and brands, loaded once and shared by the navbar, footer, home page and filters. */
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  // Staff can edit both, so moving between the dashboard and the shop loads them again.
  const area = usePathname().startsWith("/staff") ? "staff" : "shop";
  const menu = useLoad(async () => {
    const [categories, brands] = await Promise.all([categoryService.find(), brandService.find()]);
    return { categories, brands };
  }, area);
  return <CatalogContext value={menu}>{children}</CatalogContext>;
}

export function useCatalog() {
  const menu = useContext(CatalogContext);
  if (!menu) throw new Error("useCatalog needs CatalogProvider");
  return menu;
}
