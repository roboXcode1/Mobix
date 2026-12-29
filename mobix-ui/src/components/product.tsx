"use client";
import { Eye, ImageOff, ListChecks, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatPriceRange } from "@/business/format";
import type { Product } from "@/business/models";
import { cartService } from "@/business/services/cartService";
import { useAction } from "./hooks";
import { useSession } from "./session";
import { CardGrid, ShowcaseCard } from "./showcaseCard";
import { Button, LinkButton } from "./ui";

/** The product photo, or a plain placeholder when there's no working image. */
export function ProductImage({ product, className = "", compact, plain }: { product: Product; className?: string; compact?: boolean; plain?: boolean }) {
  const [failed, setFailed] = useState("");
  const src = product.imageUrl;
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden ${plain ? "bg-white" : "bg-gradient-to-br from-tint to-surface"} ${className}`}>
      {src && failed !== src ? (
        // Images can come from any host, so next/image's host allow-list doesn't fit here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={product.name} loading="lazy" referrerPolicy="no-referrer" className={`h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 ${compact ? "p-1" : plain ? "p-3" : "p-4"}`} onError={() => setFailed(src)} />
      ) : (
        <span role="img" aria-label={`${product.name}, no photo`} className="flex flex-col items-center gap-2 text-muted/70">
          <ImageOff className={compact ? "size-5" : "size-12"} strokeWidth={1.25} aria-hidden="true" />
          {!compact && <span className="text-xs font-medium">No photo yet</span>}
        </span>
      )}
    </div>
  );
}

/** The product card used wherever real products are listed. */
/** A real phone in the showcase card style, used on the home page. */
export function ProductCard({ product }: { product: Product }) {
  const { user, refreshCart } = useSession();
  const { busy, run } = useAction();
  const href = `/products/${product.id}`;
  // A card can only add to the cart when there is nothing to choose between.
  const only = product.variants.length === 1 ? product.variants[0] : null;
  return (
    <ShowcaseCard brand={product.brandName} category={product.categoryName}
      name={<Link href={href} className="hover:text-brand">{product.name}</Link>}
      price={<p className="text-xl font-extrabold break-all text-navy tabular-nums">{formatPriceRange(product.minPrice, product.maxPrice)}</p>}
      image={<Link href={href} className="block" tabIndex={-1} aria-hidden="true"><ProductImage product={product} plain className="aspect-[6/5]" /></Link>}
      badges={<span className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-xs font-semibold ${product.isAvailable ? "bg-success-tint text-success" : "bg-danger-tint text-danger"}`}>{product.isAvailable ? "In stock" : "Out of stock"}</span>}>
      <LinkButton href={href} variant="secondary" className="mt-3 w-full" aria-label={`View details of ${product.name}`}><Eye className="size-4" aria-hidden="true" />View details</LinkButton>
      {user?.role === "Customer" && product.isAvailable && (only ? (
        <Button disabled={busy} className="mt-2 w-full" aria-label={`Add ${product.name} to cart`} onClick={async () => {
          if (await run(() => cartService.add(only, 1), "Added to your cart")) refreshCart();
        }}><ShoppingCart className="size-4" aria-hidden="true" />Add to cart</Button>
      ) : (
        <LinkButton href={href} className="mt-2 w-full" aria-label={`Choose options for ${product.name}`}><ListChecks className="size-4" aria-hidden="true" />Choose options</LinkButton>
      ))}
    </ShowcaseCard>
  );
}
export function ProductGrid({ products }: { products: Product[] }) {
  return <CardGrid>{products.map((p) => <ProductCard key={p.id} product={p} />)}</CardGrid>;
}
