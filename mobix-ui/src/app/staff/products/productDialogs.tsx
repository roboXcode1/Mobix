"use client";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { formatMoney, variantLabel } from "@/business/format";
import type { NamedItem, Product, ProductInput, ProductVariant, VariantInput } from "@/business/models";
import { IMAGE_HINT, LIMITS } from "@/business/rules";
import { productService, sameBrandAndModel, variantService } from "@/business/services/catalogService";
import { Form, FormButton, type FieldSpec, type Values } from "@/components/form";
import { useAction } from "@/components/hooks";
import { Button, ConfirmButton, Dialog } from "@/components/ui";

const choices = (items: NamedItem[]) => items.map((i) => ({ value: i.id, label: i.name }));
const productFields = (brands: NamedItem[], categories: NamedItem[], p?: Product): FieldSpec[] => [
  { name: "name", label: "Name", value: p?.name, maxLength: LIMITS.title },
  { name: "model", label: "Model", value: p?.model, maxLength: LIMITS.model },
  { name: "brandId", label: "Brand", type: "select", value: p?.brandId, options: choices(brands) },
  { name: "categoryId", label: "Category", type: "select", value: p?.categoryId, options: choices(categories) },
  { name: "imageUrl", label: "Product image", type: "url", value: p?.imageUrl, maxLength: LIMITS.imageUrl, optional: true, preview: true, placeholder: "Paste an image link", hint: `${IMAGE_HINT} A link must open the picture itself.` },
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
export function Variants({ product, canEdit, onChange }: { product: Product; canEdit: boolean; onChange: () => void }) {
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {product.variants.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <span className="min-w-48 flex-1"><span className="font-medium">{variantLabel(v)}</span><span className="block text-muted">SKU {v.sku}</span></span>
            <span className="tabular-nums">{formatMoney(v.price)}</span>
            <span className="text-muted tabular-nums">{v.totalAvailableStock} in all branches</span>
            {canEdit && <span className="flex gap-2">
              <FormButton label="Edit" variant="secondary" title={`Edit ${variantLabel(v)}`} submit="Save version" success="Version saved" fields={variantFields(v)} onSubmit={(values) => variantService.save(product.id, v.id, readVariant(values))} onDone={onChange} />
              <ConfirmButton label="Delete" title={`Delete ${variantLabel(v)}?`} message="A version with stock, orders or carts can't be deleted, and a product keeps at least one." confirm="Delete version" danger action={() => variantService.remove(v.id)} success="Version deleted" onDone={onChange} />
            </span>}
          </li>
        ))}
      </ul>
      {canEdit && <FormButton label="Add version" title={`Add a version of ${product.name}`} submit="Add version" success="Version added" fields={variantFields()} onSubmit={(values) => variantService.save(product.id, null, readVariant(values))} onDone={onChange} />}
    </div>
  );
}

/** Adds a product, or edits the given one. Warns when its brand and model are already in use. */
export function ProductDialog({ product, products, brands, categories, onClose, onDone }: {
  product?: Product; products: Product[]; brands: NamedItem[]; categories: NamedItem[]; onClose: () => void; onDone: () => void;
}) {
  const [twins, setTwins] = useState(() => (product ? sameBrandAndModel(products, product.brandId, product.model, product.id) : []));
  const save = product ? "Save product" : "Add product";
  return (
    <Dialog pinned title={product ? `Edit ${product.name}` : "Add product"} onClose={onClose}>
      <Form pinned submit={twins.length ? `${save} anyway` : save} success={product ? "Product saved" : "Product added"} onCancel={onClose}
        fields={[...productFields(brands, categories, product), ...(product ? [] : variantFields())]}
        onValues={(v) => setTwins(sameBrandAndModel(products, v.number("brandId"), v.text("model"), product?.id))}
        notice={twins.length > 0 && (
          <div role="status" className="flex gap-3 rounded-xl bg-warning-tint px-3.5 py-3 text-sm text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="min-w-0 break-words"><strong className="font-semibold">Possible duplicate.</strong> The same brand and model is already used by {twins.map((p) => `${p.name} (#${p.id})`).join(", ")}.</p>
          </div>
        )}
        onSubmit={async (v) => {
          const input = readProduct(v);
          const file = v.file("imageUrlFile");
          if (file) input.imageUrl = await productService.uploadImage(file);
          if (product) await productService.update(product.id, input);
          else await productService.create(input, readVariant(v));
          onClose();
          onDone();
        }} />
    </Dialog>
  );
}

/** Asks before deleting. A product in use can't be deleted, so it offers to deactivate it instead. */
export function DeleteDialog({ product, onClose, onDone }: { product: Product; onClose: () => void; onDone: () => void }) {
  const { busy, run } = useAction();
  const units = product.totalAvailableStock;
  const [blocked, setBlocked] = useState(units > 0 ? `Branches still have ${units} in stock.` : "");
  const finish = () => { onClose(); onDone(); };

  const remove = () => run(async () => {
    const reason = await productService.remove(product.id);
    if (reason) setBlocked(`${reason}.`);
    else finish();
  });
  const deactivate = async () => {
    if (await run(() => productService.setActive(product.id, false), `${product.name} is now inactive`)) finish();
  };

  const spinner = busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />;
  return (
    <Dialog title={blocked ? "This product can't be deleted" : "Delete this product?"} onClose={onClose}>
      <div aria-live="polite" className="space-y-3 text-sm text-muted">
        <p className="text-base font-semibold break-words text-ink">{product.name} <span className="block text-sm font-normal text-muted">{product.brandName}, {product.model}</span></p>
        {!blocked ? <p>The product and its versions will be deleted. This can&apos;t be undone.</p>
          : <><p>{blocked}</p><p>{product.isActive === false ? "It's already inactive, so customers can't see or buy it." : "Deactivate it instead: it leaves the shop and can't be sold, but its stock and orders stay. You can activate it again later."}</p></>}
      </div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>{blocked && product.isActive === false ? "Close" : "Cancel"}</Button>
        {!blocked ? <Button variant="danger" disabled={busy} onClick={remove}>{spinner}Delete product</Button>
          : product.isActive !== false && <Button disabled={busy} onClick={deactivate}>{spinner}Deactivate product</Button>}
      </div>
    </Dialog>
  );
}
