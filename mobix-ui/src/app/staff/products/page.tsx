"use client";
import { ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";
import { formatMoney, formatPriceRange, variantLabel } from "@/business/format";
import type { NamedItem, Product, ProductInput, ProductVariant, VariantInput } from "@/business/models";
import { LIMITS } from "@/business/rules";
import { brandService, categoryService, productService, variantService } from "@/business/services/catalogService";
import { FormButton, type FieldSpec, type Values } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { ProductImage } from "@/components/product";
import { Button, ConfirmButton, Empty, LinkButton, Load, PageHeader, TableCard } from "@/components/ui";

const choices = (items: NamedItem[]) => items.map((i) => ({ value: i.id, label: i.name }));
const productFields = (brands: NamedItem[], categories: NamedItem[], p?: Product): FieldSpec[] => [
  { name: "name", label: "Name", value: p?.name, maxLength: LIMITS.title },
  { name: "model", label: "Model", value: p?.model, maxLength: LIMITS.model },
  { name: "brandId", label: "Brand", type: "select", value: p?.brandId, options: choices(brands) },
  { name: "categoryId", label: "Category", type: "select", value: p?.categoryId, options: choices(categories) },
  { name: "imageUrl", label: "Product Image URL", type: "url", value: p?.imageUrl, maxLength: LIMITS.imageUrl, optional: true, preview: true, placeholder: "https://example.com/product-image.jpg", hint: "A direct link to the picture itself." },
  { name: "description", label: "Description", type: "textarea", value: p?.description, maxLength: LIMITS.description, optional: true },
];
const variantFields = (v?: ProductVariant): FieldSpec[] => [
  { name: "sku", label: "SKU", value: v?.sku, maxLength: LIMITS.sku, hint: "A stock code no other version uses." },
  { name: "color", label: "Color", value: v?.color, maxLength: LIMITS.color },
  { name: "ram", label: "RAM", value: v?.ram, maxLength: LIMITS.spec, optional: true, placeholder: "8GB" },
  { name: "storage", label: "Storage", value: v?.storage, maxLength: LIMITS.spec, optional: true, placeholder: "256GB" },
  { name: "price", label: "Price", type: "number", value: v?.price, min: 0.01, max: LIMITS.price, step: 0.01 },
];
const readProduct = (v: Values): ProductInput => ({
  name: v.text("name"), model: v.text("model"), brandId: v.number("brandId"), categoryId: v.number("categoryId"),
  imageUrl: v.optional("imageUrl"), description: v.optional("description"),
});
const readVariant = (v: Values): VariantInput => ({
  sku: v.text("sku"), color: v.text("color"), ram: v.optional("ram"), storage: v.optional("storage"), price: v.number("price"),
});

/** The versions of one product, listed under its row. */
function Variants({ product, onChange }: { product: Product; onChange: () => void }) {
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {product.variants.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <span className="min-w-48 flex-1"><span className="font-medium">{variantLabel(v)}</span><span className="block text-muted">SKU {v.sku}</span></span>
            <span className="tabular-nums">{formatMoney(v.price)}</span>
            <span className="text-muted tabular-nums">{v.totalAvailableStock} in all branches</span>
            <span className="flex gap-2">
              <FormButton label="Edit" variant="secondary" title={`Edit ${variantLabel(v)}`} submit="Save version" success="Version saved" fields={variantFields(v)} onSubmit={(values) => variantService.save(product.id, v.id, readVariant(values))} onDone={onChange} />
              <ConfirmButton label="Delete" title={`Delete ${variantLabel(v)}?`} message="A version with stock, orders or carts can't be deleted, and a product keeps at least one." confirm="Delete version" danger action={() => variantService.remove(v.id)} success="Version deleted" onDone={onChange} />
            </span>
          </li>
        ))}
      </ul>
      <FormButton label="Add version" title={`Add a version of ${product.name}`} submit="Add version" success="Version added" fields={variantFields()} onSubmit={(values) => variantService.save(product.id, null, readVariant(values))} onDone={onChange} />
    </div>
  );
}

export default function StaffProductsPage() {
  const [open, setOpen] = useState<number | null>(null);
  const page = useLoad(async () => {
    const [products, brands, categories] = await Promise.all([productService.find(), brandService.find(), categoryService.find()]);
    return { products, brands, categories };
  });
  return (
    <Load from={page}>
      {({ products, brands, categories }) => {
        const ready = brands.length > 0 && categories.length > 0;
        return (
          <>
            <PageHeader title="Products" note="A product has one or more versions, each with its own price and stock.">{ready && <FormButton label="Add product" title="Add product" submit="Add product" success="Product added" fields={[...productFields(brands, categories), ...variantFields()]} onSubmit={(v) => productService.create(readProduct(v), readVariant(v))} onDone={page.reload} />}</PageHeader>
            {!ready ? <Empty title="Add a brand and a category first"><LinkButton href="/staff/catalog" className="mt-2">Brands and categories</LinkButton></Empty>
              : !products.length ? <Empty title="No products yet" /> : (
              <TableCard>
                <thead><tr><th>Phone</th><th>Brand</th><th>Category</th><th className="num">Price</th><th className="num">All branches</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {products.map((p) => (
                    <Fragment key={p.id}>
                      <tr>
                        <td><div className="flex items-center gap-3"><ProductImage product={p} compact className="size-12 shrink-0 rounded-lg border border-line" /><span><span className="font-medium">{p.name}</span> <span className="block text-muted">{p.model}</span></span></div></td><td>{p.brandName}</td><td>{p.categoryName}</td><td className="num">{formatPriceRange(p.minPrice, p.maxPrice)}</td><td className="num">{p.totalAvailableStock}</td>
                        <td><div className="flex justify-end gap-2">
                          <Button variant="secondary" aria-expanded={open === p.id} aria-label={`Versions of ${p.name}`} onClick={() => setOpen(open === p.id ? null : p.id)}>
                            <ChevronDown className={`size-4 transition-transform ${open === p.id ? "rotate-180" : ""}`} aria-hidden="true" />Versions ({p.variants.length})
                          </Button>
                          <FormButton label="Edit" variant="secondary" title={`Edit ${p.name}`} submit="Save product" success="Product saved" fields={productFields(brands, categories, p)} onSubmit={(v) => productService.update(p.id, readProduct(v))} onDone={page.reload} />
                          <ConfirmButton label="Delete" title={`Delete ${p.name}?`} message="Products with stock, orders or carts can't be deleted." confirm="Delete product" danger action={() => productService.remove(p.id)} success="Product deleted" onDone={page.reload} />
                        </div></td>
                      </tr>
                      {open === p.id && <tr><td colSpan={6} className="!bg-paper"><Variants product={p} onChange={page.reload} /></td></tr>}
                    </Fragment>
                  ))}
                </tbody>
              </TableCard>
            )}
          </>
        );
      }}
    </Load>
  );
}
