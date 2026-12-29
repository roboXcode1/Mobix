"use client";
import { ShoppingCart, Store } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { formatMoney, variantLabel } from "@/business/format";
import type { Product } from "@/business/models";
import { cartService } from "@/business/services/cartService";
import { productService } from "@/business/services/catalogService";
import { useAction, useLoad } from "@/components/hooks";
import { ProductImage } from "@/components/product";
import { useSession } from "@/components/session";
import { Breadcrumbs, Button, LinkButton, Load } from "@/components/ui";

/** The chosen version decides the price, the branch stock and what goes in the cart. */
function Details({ product }: { product: Product }) {
  const { user, refreshCart } = useSession();
  const { busy, run } = useAction();
  const [chosen, setChosen] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("1");
  const variant = product.variants.find((v) => v.id === chosen)
    ?? product.variants.find((v) => v.totalAvailableStock > 0) ?? product.variants[0];
  const max = Math.max(0, ...(variant?.stocks.map((s) => s.quantity) ?? []));

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:gap-10">
      <ProductImage product={product} plain className="h-80 rounded-3xl border border-line shadow-card md:sticky md:top-24 md:h-[36rem]" />
      <div className="min-w-0 rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">{product.brandName}, {product.categoryName}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight break-words text-navy">{product.name}</h1>
        <p className="break-words text-muted">{product.model}</p>
        {variant && <p className="mt-4 text-3xl font-extrabold break-all text-navy tabular-nums">{formatMoney(variant.price)}</p>}
        {product.description && <p className="mt-4 whitespace-pre-line break-words">{product.description}</p>}
        {!variant ? <p className="mt-6 font-medium text-danger">This phone isn&apos;t on sale yet.</p> : (
          <>
            <fieldset className="mt-6">
              <legend className="mb-2 font-semibold text-navy">Choose a version</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {product.variants.map((v) => (
                  <label key={v.id} className="cursor-pointer rounded-xl border border-line px-3.5 py-2.5 transition-colors hover:border-brand has-checked:border-brand has-checked:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-brand">
                    <input type="radio" name="variant" className="sr-only" checked={v.id === variant.id} onChange={() => { setChosen(v.id); setQuantity("1"); }} />
                    <span className="block text-sm font-semibold break-words">{variantLabel(v)}</span>
                    <span className="block text-sm text-muted tabular-nums">{formatMoney(v.price)}{v.totalAvailableStock === 0 && <span className="text-danger">, out of stock</span>}</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs break-words text-muted">SKU {variant.sku}</p>
            </fieldset>
            <div className="mt-6">
              {max === 0 ? <p className="font-medium text-danger">Out of stock at every branch</p>
                : user?.role === "Employee" ? null
                : !user ? <LinkButton href={`/login?next=/products/${product.id}`}>Log in to order</LinkButton>
                : (
                  <form className="flex items-end gap-3" onSubmit={async (e) => {
                    e.preventDefault();
                    if (await run(() => cartService.add(variant, Number(quantity)), "Added to your cart")) refreshCart();
                  }}>
                    <label className="text-sm font-medium">Quantity
                      <input type="number" min={1} max={max} required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="control mt-1 block !w-24" />
                    </label>
                    <Button type="submit" disabled={busy} className="min-h-11"><ShoppingCart className="size-4" aria-hidden="true" />Add to cart</Button>
                  </form>
                )}
            </div>
            <h2 className="mt-8 mb-2 flex items-center gap-2 font-semibold text-navy"><Store className="size-4 text-brand" aria-hidden="true" />Stock by branch</h2>
            {variant.stocks.length ? (
              <ul className="divide-y divide-line border-y border-line">
                {variant.stocks.map((s) => <li key={s.branchId} className="flex justify-between py-2"><span>{s.branchName}</span><span className={s.quantity > 0 ? "tabular-nums" : "text-danger"}>{s.quantity > 0 ? `${s.quantity} available` : "Out of stock"}</span></li>)}
              </ul>
            ) : <p className="text-muted">No branch stocks this version yet.</p>}
          </>
        )}
      </div>
    </div>
  );
}

export default function ProductPage() {
  const id = Number(useParams<{ id: string }>().id);
  const page = useLoad(() => productService.get(id), id);
  return (
    <>
      <Breadcrumbs href="/products" parent="All phones" current={page.data?.name ?? "Phone"} />
      <Load from={page}>{(product) => <Details key={product.id} product={product} />}</Load>
    </>
  );
}
