"use client";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { NamedItem } from "@/business/models";
import { filterProducts, productService } from "@/business/services/catalogService";
import { useCatalog, type CatalogMenu } from "@/components/catalogMenu";
import { useLoad } from "@/components/hooks";
import { ProductGrid, ProductGridSkeleton } from "@/components/product";
import { Button, EmptyState, LinkButton, Load, SectionHeader, Sheet, Skeleton, SkeletonGroup } from "@/components/ui";

type FilterName = "keyword" | "categoryId" | "brandId";

export function ProductsView() {
  const params = useSearchParams();
  const catalog = useCatalog();
  const products = useLoad(() => productService.find());
  const [sheet, setSheet] = useState(false);

  // The address bar holds the filters, so links, refresh and Back all work.
  const filter = { keyword: params.get("keyword") ?? "", brandId: params.get("brandId") ?? "", categoryId: params.get("categoryId") ?? "" };
  const linkWith = (name: FilterName, value: string) => {
    const query = new URLSearchParams(params);
    if (value) query.set(name, value); else query.delete(name);
    return query.size ? `/products?${query}` : "/products";
  };
  const nameOf = (list: NamedItem[] | undefined, id: string) => (list ? (list.find((i) => String(i.id) === id)?.name ?? "No longer listed") : "…");
  const chips = ([
    ["keyword", filter.keyword && `“${filter.keyword}”`],
    ["categoryId", filter.categoryId && nameOf(catalog.data?.categories, filter.categoryId)],
    ["brandId", filter.brandId && nameOf(catalog.data?.brands, filter.brandId)],
  ] as [FilterName, string][]).filter(([, label]) => label);

  const found = products.data && filterProducts(products.data, filter);
  const count = found && `${found.length.toLocaleString("en")} ${found.length === 1 ? "product" : "products"}`;

  const group = (title: string, name: "categoryId" | "brandId", items: NamedItem[]) => (
    <section>
      <h2 className="mb-1 px-3 text-sm font-semibold text-navy">{title}</h2>
      <ul className="lg:max-h-[26rem] lg:overflow-y-auto">
        {[{ id: "", name: `All ${title.toLowerCase()}` }, ...items].map((item) => {
          const on = filter[name] === String(item.id);
          return (
            <li key={item.id}>
              <Link href={linkWith(name, String(item.id))} scroll={false} aria-current={on ? "true" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:text-brand focus-visible:-outline-offset-2 aria-[current]:bg-tint aria-[current]:font-semibold aria-[current]:text-brand lg:min-h-10">
                <span className={`size-4 shrink-0 rounded-full border ${on ? "border-[5px] border-brand" : "border-muted/60"}`} aria-hidden="true" />
                <span className="min-w-0 break-words">{item.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
  const filters = (
    <Load from={catalog} skeleton={<SkeletonGroup className="space-y-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-8" />)}</SkeletonGroup>}>
      {({ categories, brands }: CatalogMenu) => <div className="space-y-6">{group("Categories", "categoryId", categories)}{group("Brands", "brandId", brands)}</div>}
    </Load>
  );

  return (
    <>
      <SectionHeader as="h1" title="Products" note={<span role="status">{count ?? (products.error ? "" : "Loading products…")}</span>}>
        <Button variant="secondary" className="lg:hidden" onClick={() => setSheet(true)}><SlidersHorizontal className="size-4" aria-hidden="true" />Filters</Button>
      </SectionHeader>
      {chips.length > 0 && (
        <ul aria-label="Active filters" className="mb-6 flex flex-wrap items-center gap-2">
          {chips.map(([name, label]) => (
            <li key={name} className="min-w-0"><Link href={linkWith(name, "")} scroll={false} aria-label={`Remove filter ${label}`} className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-tint px-3.5 text-sm font-medium text-brand-dark transition-colors hover:bg-line"><span className="truncate">{label}</span><X className="size-4 shrink-0" aria-hidden="true" /></Link></li>
          ))}
          <li><Link href="/products" scroll={false} className="inline-flex min-h-9 items-center px-2 text-sm font-semibold text-brand hover:underline">Clear all</Link></li>
        </ul>
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden rounded-2xl border border-line p-3 pt-5 lg:block">{filters}</aside>
        <section>
          <h2 className="sr-only">Results</h2>
          <Load from={products} skeleton={<ProductGridSkeleton count={6} columns={3} />}>
            {(all) => found?.length ? <ProductGrid products={found} columns={3} />
              : !all.length ? <EmptyState title="No products listed yet">Check back soon.</EmptyState>
              : <EmptyState icon={SearchX} title="No products match">Try another word, or remove a filter.<br /><LinkButton variant="secondary" href="/products" className="mt-4">Clear all</LinkButton></EmptyState>}
          </Load>
        </section>
      </div>
      {sheet && <Sheet title="Filters" side="bottom" onClose={() => setSheet(false)} footer={<Button className="w-full" onClick={() => setSheet(false)}>{count ? `Show ${count}` : "Done"}</Button>}>{filters}</Sheet>}
    </>
  );
}
