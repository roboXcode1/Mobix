"use client";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney, variantLabel } from "@/business/format";
import { LIMITS } from "@/business/rules";
import { cartService } from "@/business/services/cartService";
import { Form } from "@/components/form";
import { Gate } from "@/components/gate";
import { useAction, useLoad } from "@/components/hooks";
import { ProductImage } from "@/components/product";
import { useSession } from "@/components/session";
import { useProductsById } from "@/components/useProducts";
import { Button, Card, ConfirmButton, Empty, LinkButton, Load, PageHeader } from "@/components/ui";

function Cart() {
  const router = useRouter();
  const { refreshCart } = useSession();
  const { busy, run } = useAction();
  const view = useLoad(() => cartService.view());
  const products = useProductsById();
  const changed = () => { view.reload(); refreshCart(); };

  return (
    <>
      <PageHeader title="Your cart">
        {!!view.data?.cart.items.length && <ConfirmButton label="Empty cart" title="Empty your cart?" message="Every item will be removed." confirm="Empty cart" danger action={() => cartService.clear()} success="Cart emptied" onDone={changed} />}
      </PageHeader>
      <Load from={view}>
        {({ cart, branches, maxByVariant }) => {
          if (!cart.items.length) return <Empty icon={ShoppingCart} title="Your cart is empty"><LinkButton href="/products" className="mt-2">Browse phones</LinkButton></Empty>;
          const ready = branches.filter((b) => !b.missing.length);
          return (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <Card>
                <ul className="divide-y divide-line">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
                      {products[item.productId] && <ProductImage product={products[item.productId]!} plain compact className="size-24 rounded-xl border border-line" />}
                      <div className="min-w-40 flex-1"><Link href={`/products/${item.productId}`} className="font-medium hover:text-brand">{item.productName}</Link><p className="text-sm text-muted">{item.productModel}, {variantLabel(item)}</p><p className="text-sm text-muted">{formatMoney(item.unitPrice)} each</p></div>
                      <div className="flex items-center gap-1">
                        <Button variant="secondary" aria-label={`One fewer ${item.productName}, ${variantLabel(item)}`} disabled={busy || item.quantity <= 1}
                          onClick={async () => { if (await run(() => cartService.setQuantity(item, Math.min(item.quantity - 1, maxByVariant[item.productVariantId] || 1), Math.max(1, maxByVariant[item.productVariantId])))) changed(); }}><Minus className="size-4" aria-hidden="true" /></Button>
                        <span className="w-10 text-center tabular-nums">{item.quantity}</span>
                        <Button variant="secondary" aria-label={`One more ${item.productName}, ${variantLabel(item)}`} disabled={busy || item.quantity >= maxByVariant[item.productVariantId]}
                          onClick={async () => { if (await run(() => cartService.setQuantity(item, item.quantity + 1, maxByVariant[item.productVariantId]))) changed(); }}><Plus className="size-4" aria-hidden="true" /></Button>
                      </div>
                      <span className="w-28 text-right font-medium tabular-nums">{formatMoney(item.subtotal)}</span>
                      <Button variant="quiet" className="!px-0" disabled={busy} aria-label={`Remove ${item.productName}, ${variantLabel(item)}`}
                        onClick={async () => { if (await run(() => cartService.remove(item.id), "Item removed")) changed(); }}>Remove</Button>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card>
                <h2 className="mb-5 flex flex-wrap justify-between gap-2 border-b border-line pb-4 text-xl font-bold text-navy"><span>Total</span><span className="tabular-nums">{formatMoney(cart.totalAmount)}</span></h2>
                {ready.length ? (
                  <Form submit="Place order" success="Order placed" fields={[
                    { name: "branchId", label: "Order from", type: "select", value: ready[0].branch.id, options: ready.map(({ branch }) => ({ value: branch.id, label: branch.name })), hint: "Branches that have everything in your cart." },
                    { name: "address", label: "Shipping address", type: "textarea", maxLength: LIMITS.address },
                  ]} onSubmit={async (v) => {
                    const order = await cartService.checkout(v.number("branchId"), v.text("address"));
                    refreshCart();
                    router.push(`/orders/${order.id}`);
                  }} />
                ) : (
                  <div className="text-sm"><p className="font-medium">No single branch has everything in your cart.</p><p className="mt-1 text-muted">Lower a quantity or remove an item. What each branch is short of:</p>
                    <ul className="mt-3 space-y-2">{branches.map(({ branch, missing }) => <li key={branch.id}><span className="font-medium">{branch.name}:</span> {missing.join(", ")}</li>)}</ul></div>
                )}
              </Card>
            </div>
          );
        }}
      </Load>
    </>
  );
}
export default function CartPage() {
  return <Gate allow="customer"><Cart /></Gate>;
}
