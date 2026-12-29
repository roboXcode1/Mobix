"use client";
import { Search, SearchX } from "lucide-react";
import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { brandService, categoryService, productService } from "@/business/services/catalogService";
import { DemoShowcase } from "@/components/demo/showcase";
import { useLoad } from "@/components/hooks";
import { ProductGrid } from "@/components/product";
import { Button, Empty, LinkButton, Load, PageHeader } from "@/components/ui";

function Products() {
  const params = useSearchParams();
  const filter = { keyword: params.get("keyword") ?? "", brandId: params.get("brandId") ?? "", categoryId: params.get("categoryId") ?? "" };
  const products = useLoad(() => productService.find(filter), params.toString());
  const options = useLoad(async () => {
    const [brands, categories] = await Promise.all([brandService.find(), categoryService.find()]);
    return { brands, categories };
  });
  return (
    <>
      <PageHeader title="Phones" note={products.data && `${products.data.length} found`} />
      <Load from={options}>
        {({ brands, categories }) => (
          <Form key={params.toString()} action="/products" className="mb-6 grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input type="search" name="keyword" defaultValue={filter.keyword} aria-label="Search by name or model" placeholder="Search by name or model" className="control !pl-10" />
            </div>
            <select name="brandId" defaultValue={filter.brandId} aria-label="Brand" className="control">
              <option value="">All brands</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <select name="categoryId" defaultValue={filter.categoryId} aria-label="Category" className="control">
              <option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Button type="submit">Search</Button>
          </Form>
        )}
      </Load>
      <Load from={products}>
        {(list) => list.length ? <ProductGrid products={list} /> : <Empty icon={SearchX} title="No phones match">Try a different search.<br /><LinkButton variant="secondary" href="/products" className="mt-3">Clear filters</LinkButton></Empty>}
      </Load>
      {options.data && (
        <div className="mt-12">
          <DemoShowcase key={params.toString()} tiles keyword={filter.keyword}
            brand={options.data.brands.find((b) => String(b.id) === filter.brandId)?.name}
            category={options.data.categories.find((c) => String(c.id) === filter.categoryId)?.name} />
        </div>
      )}
    </>
  );
}
export default function ProductsPage() {
  return <Suspense><Products /></Suspense>;
}
