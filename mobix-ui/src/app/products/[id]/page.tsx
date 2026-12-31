import type { Metadata } from "next";
import { pageInfoService } from "@/business/services/pageInfoService";
import { ProductView } from "./productView";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  return pageInfoService.product((await params).id);
}

export default function ProductPage() {
  return <ProductView />;
}
