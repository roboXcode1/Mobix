"use client";
import { ChevronDown, ChevronLeft, ChevronRight, Pencil, Plus, Power, Search, SearchX, Trash2 } from "lucide-react";
import { Fragment, useState } from "react";
import { formatPriceRange } from "@/business/format";
import type { NamedItem, Product } from "@/business/models";
import { stockLevel, type StockLevel } from "@/business/rules";
import { brandService, categoryService, PRODUCT_SORTS, productService, queryProducts, type ProductSort, type StaffProductQuery } from "@/business/services/catalogService";
import { ActionMenu } from "@/components/actionMenu";
import { useAction, useLoad, useMediaQuery } from "@/components/hooks";
import { ProductImage } from "@/components/product";
import { Badge, Button, Empty, Input, LinkButton, Load, PageHeader } from "@/components/ui";
import { DeleteDialog, ProductDialog, Variants } from "./productDialogs";

const PAGE_SIZE = 10;
const START: StaffProductQuery = { search: "", brandId: "", categoryId: "", stock: "", sort: "newest" };
const STOCK = {
  in: { label: "In stock", tone: "success" },
  low: { label: "Low stock", tone: "warning" },
  out: { label: "Out of stock", tone: "danger" },
} as const;

function StockBadge({ quantity }: { quantity: number }) {
  const { label, tone } = STOCK[stockLevel(quantity)];
  return <Badge tone={tone} className="whitespace-nowrap">{label}</Badge>;
}

type Change = (change: Partial<StaffProductQuery>) => void;
function Toolbar({ query, onChange, brands, categories }: { query: StaffProductQuery; onChange: Change; brands: NamedItem[]; categories: NamedItem[] }) {
  const items = (list: NamedItem[]) => list.map((i) => <option key={i.id} value={i.id}>{i.name}</option>);
  return (
    <div role="search" aria-label="Product list" className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card md:grid-cols-4 xl:grid-cols-[minmax(0,1fr)_repeat(4,minmax(0,9.25rem))]">
      <div className="relative col-span-2 md:col-span-4 xl:col-span-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input type="search" value={query.search} onChange={(e) => onChange({ search: e.target.value })} aria-label="Search by name, model or SKU" placeholder="Name, model or SKU" className="!pl-10" />
      </div>
      <select aria-label="Brand" value={query.brandId} onChange={(e) => onChange({ brandId: e.target.value })} className="control truncate !px-3"><option value="">All brands</option>{items(brands)}</select>
      <select aria-label="Category" value={query.categoryId} onChange={(e) => onChange({ categoryId: e.target.value })} className="control truncate !px-3"><option value="">All categories</option>{items(categories)}</select>
      <select aria-label="Stock status" value={query.stock} onChange={(e) => onChange({ stock: e.target.value as StockLevel | "" })} className="control truncate !px-3">
        <option value="">Any stock</option>{Object.entries(STOCK).map(([level, { label }]) => <option key={level} value={level}>{label}</option>)}
      </select>
      <select aria-label="Sort by" value={query.sort} onChange={(e) => onChange({ sort: e.target.value as ProductSort })} className="control truncate !px-3">
        {Object.entries(PRODUCT_SORTS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}

function ProductList({ products, brands, categories, reload }: { products: Product[]; brands: NamedItem[]; categories: NamedItem[]; reload: () => void }) {
  const [query, setQuery] = useState(START);
  const [wantedPage, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; product: Product } | null>(null);
  const { busy, run } = useAction();
  const asTable = useMediaQuery("(min-width: 48rem)");
  const allColumns = useMediaQuery("(min-width: 80rem)");

  const change: Change = (part) => { setQuery({ ...query, ...part }); setPage(1); };
  const found = queryProducts(products, query);
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  // The list can get shorter, after a delete for example.
  const page = Math.min(wantedPage, pages);
  const start = (page - 1) * PAGE_SIZE;
  const shown = found.slice(start, start + PAGE_SIZE);
  const filtered = !!(query.search.trim() || query.brandId || query.categoryId || query.stock);

  const details = (p: Product) => (
    <div className="flex min-w-0 items-center gap-3">
      <ProductImage product={p} compact className="size-12 rounded-lg border border-line" />
      <div className="min-w-0">
        <p className="font-medium break-words">{p.name}</p>
        <p className="break-words text-muted">{p.model}</p>
        {!allColumns && <p className="text-xs break-words text-muted">{p.brandName}, {p.categoryName}</p>}
        {p.isActive === false && <Badge className="mt-1">Inactive</Badge>}
      </div>
    </div>
  );
  const actions = (p: Product) => (
    <div className="flex justify-end gap-2">
      <Button variant="secondary" className="!px-3 max-md:flex-1" aria-expanded={open === p.id} aria-label={`Versions of ${p.name}`} onClick={() => setOpen(open === p.id ? null : p.id)}>
        Versions ({p.variants.length})<ChevronDown className={`size-4 transition-transform ${open === p.id ? "rotate-180" : ""}`} aria-hidden="true" />
      </Button>
      <ActionMenu label={`More actions for ${p.name}`} actions={[
        { label: "Edit", icon: Pencil, onSelect: () => setDialog({ kind: "edit", product: p }) },
        ...(p.isActive === false ? [{ label: "Activate", icon: Power, onSelect: async () => {
          if (!busy && await run(() => productService.setActive(p.id, true), `${p.name} is back in the shop`)) reload();
        } }] : []),
        { label: "Delete", icon: Trash2, danger: true, onSelect: () => setDialog({ kind: "delete", product: p }) },
      ]} />
    </div>
  );

  return (
    <>
      <Toolbar query={query} onChange={change} brands={brands} categories={categories} />
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3 text-sm">
        <p role="status" className="text-muted">{found.length} {found.length === 1 ? "product" : "products"}{filtered && ` of ${products.length}`}</p>
        {filtered && <Button variant="quiet" className="!px-0" onClick={() => change({ ...START, sort: query.sort })}>Clear filters</Button>}
      </div>
      {!shown.length ? <Empty icon={SearchX} title="No products match">Try another word, or clear the filters.</Empty> : asTable ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card [&_td]:!px-3 [&_th]:!px-3 [&_th:first-child]:rounded-tl-2xl [&_th:last-child]:rounded-tr-2xl [&_tr>:first-child]:!pl-5 [&_tr>:last-child]:!pr-5">
          <table className="table !min-w-0 table-fixed">
            <thead><tr><th>Product</th>{allColumns && <><th className="w-[7.5rem]">Brand</th><th className="w-[7.5rem]">Category</th></>}<th className="num w-[7.5rem]">Price</th><th className="w-[8rem]">Total stock</th><th className="w-[13.75rem]"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <Fragment key={p.id}>
                  <tr>
                    <td>{details(p)}</td>
                    {allColumns && <><td className="break-words">{p.brandName}</td><td className="break-words">{p.categoryName}</td></>}
                    <td className="num break-words">{formatPriceRange(p.minPrice, p.maxPrice)}</td>
                    <td><p className="mb-1 font-medium tabular-nums">{p.totalAvailableStock}</p><StockBadge quantity={p.totalAvailableStock} /></td>
                    <td>{actions(p)}</td>
                  </tr>
                  {open === p.id && <tr><td colSpan={allColumns ? 6 : 4} className="!bg-paper"><Variants product={p} onChange={reload} /></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-surface p-4 text-sm shadow-card">
              {details(p)}
              <div className="my-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-base font-bold text-navy tabular-nums">{formatPriceRange(p.minPrice, p.maxPrice)}</p>
                <p className="flex items-center gap-2"><span className="text-muted tabular-nums">Total stock: {p.totalAvailableStock}</span><StockBadge quantity={p.totalAvailableStock} /></p>
              </div>
              {actions(p)}
              {open === p.id && <div className="mt-4"><Variants product={p} onChange={reload} /></div>}
            </li>
          ))}
        </ul>
      )}
      {found.length > PAGE_SIZE && (
        <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted tabular-nums">{start + 1} to {start + shown.length} of {found.length}</p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" aria-label="Previous page" className="!px-3" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
            <span className="px-1 tabular-nums">Page {page} of {pages}</span>
            <Button variant="secondary" aria-label="Next page" className="!px-3" disabled={page === pages} onClick={() => setPage(page + 1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
          </div>
        </nav>
      )}
      {dialog?.kind === "edit" && <ProductDialog product={dialog.product} products={products} brands={brands} categories={categories} onClose={() => setDialog(null)} onDone={reload} />}
      {dialog?.kind === "delete" && <DeleteDialog product={dialog.product} onClose={() => setDialog(null)} onDone={reload} />}
    </>
  );
}

export default function StaffProductsPage() {
  const [adding, setAdding] = useState(false);
  const page = useLoad(async () => {
    const [products, brands, categories] = await Promise.all([productService.findAll(), brandService.find(), categoryService.find()]);
    return { products, brands, categories };
  });
  return (
    <Load from={page}>
      {({ products, brands, categories }) => {
        const ready = brands.length > 0 && categories.length > 0;
        return (
          <>
            <PageHeader title="Products" note="A product has one or more versions, each with its own price and stock.">{ready && <Button onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden="true" />Add product</Button>}</PageHeader>
            {!ready ? <Empty title="Add a brand and a category first"><LinkButton href="/staff/catalog" className="mt-2">Brands and categories</LinkButton></Empty>
              : !products.length ? <Empty title="No products yet" />
              : <ProductList products={products} brands={brands} categories={categories} reload={page.reload} />}
            {adding && <ProductDialog products={products} brands={brands} categories={categories} onClose={() => setAdding(false)} onDone={page.reload} />}
          </>
        );
      }}
    </Load>
  );
}
