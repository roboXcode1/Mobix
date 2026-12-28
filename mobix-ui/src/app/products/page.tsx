"use client";
import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { brandService, categoryService, productService } from "@/business/services/catalogService";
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
          <Form key={params.toString()} action="/products" className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
            <input type="search" name="keyword" defaultValue={filter.keyword} aria-label="Search by name or model" placeholder="Search by name or model" className="control" />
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
        {(list) => list.length ? <ProductGrid products={list} /> : <Empty title="No phones match">Try a different search.<br /><LinkButton variant="secondary" href="/products" className="mt-3">Clear filters</LinkButton></Empty>}
      </Load>
    </>
  );
}
export default function ProductsPage() {
  return <Suspense><Products /></Suspense>;
}
