"use client";
import { ChevronDown, Pencil, Plus, Power, SearchX, Trash2 } from "lucide-react";
import { Fragment, useState } from "react";
import { formatPriceRange } from "@/business/format";
import type { NamedItem, Product } from "@/business/models";
import { isManager, type StockLevel } from "@/business/rules";
import { brandService, categoryService, PRODUCT_SORTS, productService, queryProducts, type ProductSort, type StaffProductQuery } from "@/business/services/catalogService";
import { ActionMenu } from "@/components/actionMenu";
import { useAction, useLoad, useMediaQuery } from "@/components/hooks";
import { Pager, pageOf } from "@/components/pager";
import { ProductImage } from "@/components/product";
import { useSession } from "@/components/session";
import { STOCK, StockBadge } from "@/components/stockBadge";
import { Badge, Button, Empty, LinkButton, Load, PageHeader, SearchInput } from "@/components/ui";
import { DeleteDialog, ProductDialog, Variants } from "./productDialogs";

const START: StaffProductQuery = { search: "", brandId: "", categoryId: "", stock: "", sort: "newest" };

/** Wraps between words. A single word wider than its column ends in dots instead of breaking. */
const NAME = "overflow-hidden text-ellipsis";

type Change = (change: Partial<StaffProductQuery>) => void;
function Toolbar({ query, onChange, brands, categories }: { query: StaffProductQuery; onChange: Change; brands: NamedItem[]; categories: NamedItem[] }) {
  const items = (list: NamedItem[]) => list.map((i) => <option key={i.id} value={i.id}>{i.name}</option>);
  return (
    <div role="search" aria-label="Product list" className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card md:grid-cols-4 xl:grid-cols-[minmax(0,1fr)_repeat(4,minmax(0,9.25rem))]">
      <SearchInput value={query.search} onChange={(e) => onChange({ search: e.target.value })} label="Search by name, model or SKU" placeholder="Name, model or SKU" className="col-span-2 md:col-span-4 xl:col-span-1" />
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

function ProductList({ canEdit, products, brands, categories, reload }: { canEdit: boolean; products: Product[]; brands: NamedItem[]; categories: NamedItem[]; reload: () => void }) {
  const [query, setQuery] = useState(START);
  const [wantedPage, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; product: Product } | null>(null);
  const { busy, run } = useAction();
  const asTable = useMediaQuery("(min-width: 48rem)");
  const allColumns = useMediaQuery("(min-width: 80rem)");

  const change: Change = (part) => { setQuery({ ...query, ...part }); setPage(1); };
  const found = queryProducts(products, query);
  const at = pageOf(found, wantedPage);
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
      {canEdit && <ActionMenu label={`More actions for ${p.name}`} actions={[
        { label: "Edit", icon: Pencil, onSelect: () => setDialog({ kind: "edit", product: p }) },
        ...(p.isActive === false ? [{ label: "Activate", icon: Power, onSelect: async () => {
          if (!busy && await run(() => productService.setActive(p.id, true), `${p.name} is back in the shop`)) reload();
        } }] : []),
        { label: "Delete", icon: Trash2, danger: true, onSelect: () => setDialog({ kind: "delete", product: p }) },
      ]} />}
    </div>
  );

  return (
    <>
      <Toolbar query={query} onChange={change} brands={brands} categories={categories} />
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3 text-sm">
        <p role="status" className="text-muted">{found.length} {found.length === 1 ? "product" : "products"}{filtered && ` of ${products.length}`}</p>
        {filtered && <Button variant="quiet" className="!px-0" onClick={() => change({ ...START, sort: query.sort })}>Clear filters</Button>}
      </div>
      {!at.shown.length ? <Empty icon={SearchX} title="No products match">Try another word, or clear the filters.</Empty> : asTable ? (
        <div className="rounded-2xl border border-line bg-surface shadow-card [&_td]:!px-3 [&_th]:!px-3 [&_th:first-child]:rounded-tl-2xl [&_th:last-child]:rounded-tr-2xl [&_tr>:first-child]:!pl-5 [&_tr>:last-child]:!pr-5">
          <table className="table !min-w-0 table-fixed">
            <thead><tr><th>Product</th>{allColumns && <><th className="w-[8.25rem]">Brand</th><th className="w-[8.25rem]">Category</th></>}<th className="num w-[7.5rem]">Price</th><th className="w-[8rem]">Total stock</th><th className="w-[13.75rem]"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {at.shown.map((p) => (
                <Fragment key={p.id}>
                  <tr>
                    <td>{details(p)}</td>
                    {allColumns && <><td className={NAME} title={p.brandName ?? undefined}>{p.brandName}</td><td className={NAME} title={p.categoryName ?? undefined}>{p.categoryName}</td></>}
                    <td className="num break-words">{formatPriceRange(p.minPrice, p.maxPrice)}</td>
                    <td><p className="mb-1 font-medium tabular-nums">{p.totalAvailableStock}</p><StockBadge quantity={p.totalAvailableStock} /></td>
                    <td>{actions(p)}</td>
                  </tr>
                  {open === p.id && <tr><td colSpan={allColumns ? 6 : 4} className="!bg-paper"><Variants product={p} canEdit={canEdit} onChange={reload} /></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="space-y-3">
          {at.shown.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-surface p-4 text-sm shadow-card">
              {details(p)}
              <div className="my-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-base font-bold text-navy tabular-nums">{formatPriceRange(p.minPrice, p.maxPrice)}</p>
                <p className="flex items-center gap-2"><span className="text-muted tabular-nums">Total stock: {p.totalAvailableStock}</span><StockBadge quantity={p.totalAvailableStock} /></p>
              </div>
              {actions(p)}
              {open === p.id && <div className="mt-4"><Variants product={p} canEdit={canEdit} onChange={reload} /></div>}
            </li>
          ))}
        </ul>
      )}
      <Pager at={at} onPage={setPage} />
      {dialog?.kind === "edit" && <ProductDialog product={dialog.product} products={products} brands={brands} categories={categories} onClose={() => setDialog(null)} onDone={reload} />}
      {dialog?.kind === "delete" && <DeleteDialog product={dialog.product} onClose={() => setDialog(null)} onDone={reload} />}
    </>
  );
}

export default function StaffProductsPage() {
  const canEdit = isManager(useSession().user);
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
            <PageHeader note="A product has one or more versions, each with its own price and stock.">{canEdit && ready && <Button onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden="true" />Add product</Button>}</PageHeader>
            {canEdit && !ready ? <Empty title="Add a brand and a category first"><LinkButton href="/staff/catalog" className="mt-2">Brands and categories</LinkButton></Empty>
              : !products.length ? <Empty title="No products yet" />
              : <ProductList canEdit={canEdit} products={products} brands={brands} categories={categories} reload={page.reload} />}
            {adding && <ProductDialog products={products} brands={brands} categories={categories} onClose={() => setAdding(false)} onDone={page.reload} />}
          </>
        );
      }}
    </Load>
  );
}
