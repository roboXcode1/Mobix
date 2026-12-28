"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { formatMoney } from "@/business/format";
import { cartService } from "@/business/services/cartService";
import { productService } from "@/business/services/catalogService";
import { stockService } from "@/business/services/stockService";
import { useAction, useLoad } from "@/components/hooks";
import { ProductImage } from "@/components/product";
import { useSession } from "@/components/session";
import { Button, LinkButton, Load } from "@/components/ui";

export default function ProductPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { user, refreshCart } = useSession();
  const { busy, run } = useAction();
  const [quantity, setQuantity] = useState("1");
  const page = useLoad(async () => {
    const [product, stocks] = await Promise.all([productService.get(id), stockService.byProduct(id)]);
    return { product, stocks };
  }, id);

  return (
    <>
      <Link href="/products" className="mb-4 inline-block text-sm text-brand hover:underline">All phones</Link>
      <Load from={page}>
        {({ product, stocks }) => {
          const max = Math.max(0, ...stocks.map((s) => s.quantity));
          return (
            <div className="grid gap-8 md:grid-cols-2">
              <ProductImage product={product} className="h-80 rounded-lg md:h-[28rem]" />
              <div>
                <p className="text-muted">{product.phoneBrandName}, {product.categoryName}</p>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight break-words">{product.name}</h1>
                <p className="break-words text-muted">{product.model}</p>
                <p className="mt-4 text-2xl font-semibold tabular-nums">{formatMoney(product.price)}</p>
                {product.description && <p className="mt-4 whitespace-pre-line break-words">{product.description}</p>}
                <div className="mt-6">
                  {max === 0 ? <p className="font-medium text-danger">Out of stock at every branch</p>
                    : user?.role === "Employee" ? null
                    : !user ? <LinkButton href={`/login?next=/products/${id}`}>Log in to order</LinkButton>
                    : (
                      <form className="flex items-end gap-3" onSubmit={async (e) => {
                        e.preventDefault();
                        if (await run(() => cartService.add(product, Number(quantity)), "Added to your cart")) refreshCart();
                      }}>
                        <label className="text-sm font-medium">Quantity
                          <input type="number" min={1} max={max} required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="control mt-1 block !w-24" />
                        </label>
                        <Button type="submit" disabled={busy}>Add to cart</Button>
                      </form>
                    )}
                </div>
                <h2 className="mt-8 mb-2 font-semibold">Stock by branch</h2>
                {stocks.length ? (
                  <ul className="divide-y divide-line border-y border-line">
                    {stocks.map((s) => <li key={s.id} className="flex justify-between py-2"><span>{s.branchName}</span><span className={s.quantity > 0 ? "tabular-nums" : "text-danger"}>{s.quantity > 0 ? `${s.quantity} available` : "Out of stock"}</span></li>)}
                  </ul>
                ) : <p className="text-muted">No branch stocks this phone yet.</p>}
              </div>
            </div>
          );
        }}
      </Load>
    </>
  );
}
