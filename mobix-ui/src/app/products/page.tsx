import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGridSkeleton } from "@/components/product";
import { ProductsView } from "./productsView";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse every product at Mobix. Filter by category or brand and check prices and availability.",
};

export default function ProductsPage() {
  return <Suspense fallback={<ProductGridSkeleton columns={3} />}><ProductsView /></Suspense>;
}
