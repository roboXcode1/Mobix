"use client";
import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { formatPrice, variantLabel } from "@/business/format";
import type { Product } from "@/business/models";
import { cartService } from "@/business/services/cartService";
import { hasOnlyDefaultVariant, productService } from "@/business/services/catalogService";
import { useAction, useLoad } from "@/components/hooks";
import { ProductImage } from "@/components/product";
import { useSession } from "@/components/session";
import { Breadcrumbs, Button, Input, LinkButton, Load, Skeleton, SkeletonGroup } from "@/components/ui";

/** The chosen version decides the price, the branch stock and what goes in the cart. */
function Details({ product }: { product: Product }) {
  const { user, loading, refreshCart } = useSession();
  const { busy, run } = useAction();
  const [chosen, setChosen] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("1");
  const variant = product.variants.find((v) => v.id === chosen)
    ?? product.variants.find((v) => v.totalAvailableStock > 0) ?? product.variants[0];
  const max = Math.max(0, ...(variant?.stocks.map((s) => s.quantity) ?? []));
  const canOrder = !!variant && max > 0 && user?.role === "Customer";

  // Shown beside the details on larger screens and in the bottom bar on phones.
  const order = (className: string) =>
    !variant || loading || user?.role === "Employee" ? null
      : max === 0 ? <Button disabled className={className}>Out of stock</Button>
      : !user ? <LinkButton href={`/login?next=/products/${product.id}`} className={className}>Log in to order</LinkButton>
      : <Button type="submit" form="order" disabled={busy} className={className}><ShoppingCart className="size-4" aria-hidden="true" />Add to cart</Button>;
  const barButton = order("px-6");

  return (
    <>
      <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-12">
        <div className="self-start md:sticky md:top-24"><ProductImage product={product} eager className="aspect-square max-h-[70dvh] w-full rounded-2xl" /></div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{product.brandName}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight break-words text-navy lg:text-[2rem] lg:leading-tight">{product.name}</h1>
          <p className="mt-1 break-words text-muted">Model: {product.model}</p>
          {variant && <p className="mt-5 text-3xl font-bold break-words text-navy tabular-nums">{formatPrice(variant.price)}</p>}
          {product.description && <p className="mt-5 whitespace-pre-line break-words">{product.description}</p>}
          {!variant ? <p className="mt-6 font-medium text-danger">This product isn&apos;t on sale yet.</p> : (
            <>
              {!hasOnlyDefaultVariant(product) && (
                <fieldset className="mt-6">
                  <legend className="mb-2 font-semibold text-navy">Choose a version</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {product.variants.map((v) => (
                      <label key={v.id} className="cursor-pointer rounded-xl border border-line px-4 py-2.5 transition-colors hover:border-brand has-checked:border-brand has-checked:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
                        <input type="radio" name="variant" className="sr-only" checked={v.id === variant.id} onChange={() => { setChosen(v.id); setQuantity("1"); }} />
                        <span className="block text-sm font-semibold break-words">{variantLabel(v)}</span>
                        <span className="block text-sm text-muted tabular-nums">{formatPrice(v.price)}{v.totalAvailableStock === 0 && <span className="text-danger">, out of stock</span>}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <form id="order" className="mt-6 flex items-end gap-3" onSubmit={async (e) => {
                e.preventDefault();
                if (canOrder && await run(() => cartService.add(variant, Number(quantity)), "Added to your cart")) refreshCart();
              }}>
                {canOrder && (
                  <label className="text-sm font-medium">Quantity
                    <Input type="number" min={1} max={max} required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 block !w-24" />
                  </label>
                )}
                {order("px-8 max-md:hidden")}
              </form>
              <section className="mt-10">
                <h2 className="mb-2 text-lg font-semibold text-navy">Available at these branches</h2>
                {variant.stocks.some((s) => s.quantity > 0) ? (
                  <ul className="divide-y divide-line border-y border-line">
                    {variant.stocks.filter((s) => s.quantity > 0).map((s) => (
                      <li key={s.branchId} className="flex min-h-12 items-center justify-between gap-4 py-1">
                        <Link href={`/branches/${s.branchId}`} className="inline-flex min-h-11 min-w-0 items-center font-medium break-words text-brand hover:underline">{s.branchName ?? "Branch"}</Link>
                        <span className="shrink-0 text-sm text-success tabular-nums">{s.quantity} available</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-muted">No branch has this in stock right now.</p>}
              </section>
            </>
          )}
        </div>
      </div>
      {barButton && (
        <div className="sticky bottom-0 z-30 -mx-4 mt-8 flex items-center justify-between gap-4 border-t border-line bg-surface px-4 py-3 md:hidden">
          <p className="min-w-0 text-lg font-bold break-words text-navy tabular-nums">{formatPrice(variant.price)}</p>{barButton}
        </div>
      )}
    </>
  );
}

const skeleton = (
  <SkeletonGroup className="grid gap-8 md:grid-cols-2 lg:gap-12">
    <Skeleton className="aspect-square max-h-[70dvh] w-full !rounded-2xl" />
    <div className="space-y-4"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-3/4" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-10 w-1/2" /><Skeleton className="h-24" /><Skeleton className="h-11 w-44 !rounded-xl" /></div>
  </SkeletonGroup>
);

export function ProductView() {
  const id = Number(useParams<{ id: string }>().id);
  const page = useLoad(() => productService.get(id), id);
  const product = page.data;
  return (
    <>
      {page.error && <h1 className="sr-only">Product</h1>}
      <Breadcrumbs href="/products" parent="Products" current={product?.name ?? "Product"}
        middle={product?.categoryName ? { href: `/products?categoryId=${product.categoryId}`, label: product.categoryName } : undefined} />
      <Load from={page} skeleton={skeleton}>{(p) => <Details key={p.id} product={p} />}</Load>
    </>
  );
}
