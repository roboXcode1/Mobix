"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatPriceRange } from "@/business/format";
import type { Product } from "@/business/models";
import { isImageAddress } from "@/business/rules";
import { CategoryIcon } from "./categoryIcon";
import { Badge, Skeleton, SkeletonGroup } from "./ui";

/** The product photo, or its category's icon when there's no working image. */
export function ProductImage({ product, className = "", compact, eager }: { product: Product; className?: string; compact?: boolean; eager?: boolean }) {
  const [failed, setFailed] = useState("");
  const src = product.imageUrl;
  return (
    <div className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-paper ${className}`}>
      {src && isImageAddress(src) && failed !== src ? (
        // Staff can link a photo on any host. Unoptimized, so our server never fetches those links itself.
        <Image src={src} alt={product.name} fill unoptimized loading={eager ? "eager" : "lazy"} referrerPolicy="no-referrer"
          className={`object-contain mix-blend-multiply ${compact ? "p-1" : "p-4"}`} onError={() => setFailed(src)} />
      ) : (
        <span role="img" aria-label={`${product.name}, no photo`} className="text-muted/60"><CategoryIcon name={product.categoryName} className={compact ? "size-5" : "size-16"} /></span>
      )}
    </div>
  );
}

/** The one product card. The whole card is a single link. */
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="h-full">
      <Link href={`/products/${product.id}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-shadow duration-200 hover:shadow-card">
        <div className="relative">
          <ProductImage product={product} className={`aspect-square ${product.isAvailable ? "" : "opacity-60"}`} />
          {!product.isAvailable && <Badge tone="danger" className="absolute top-3 left-3">Out of stock</Badge>}
        </div>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <p className="truncate text-sm text-muted">{product.brandName}</p>
          <h3 className="mt-0.5 line-clamp-2 leading-snug font-semibold break-words text-navy">{product.name}</h3>
          <p className="mt-1 truncate text-sm text-muted">{product.categoryName}</p>
          <p className="mt-auto pt-3 text-base font-bold break-words text-navy tabular-nums sm:text-lg">{product.variants.length ? formatPriceRange(product.minPrice, product.maxPrice) : "Not on sale yet"}</p>
        </div>
      </Link>
    </article>
  );
}

const COLUMNS = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };
const gridClass = (columns: 3 | 4) => `grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-6 ${COLUMNS[columns]}`;

export function ProductGrid({ products, columns = 4 }: { products: Product[]; columns?: 3 | 4 }) {
  return <ul className={gridClass(columns)}>{products.map((p) => <li key={p.id} className="min-w-0"><ProductCard product={p} /></li>)}</ul>;
}

export function ProductGridSkeleton({ count = 8, columns = 4 }: { count?: number; columns?: 3 | 4 }) {
  return (
    <SkeletonGroup className={gridClass(columns)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line">
          <Skeleton className="aspect-square !rounded-none" />
          <div className="space-y-2.5 p-3 sm:p-4"><Skeleton className="h-3.5 w-1/3" /><Skeleton className="h-9" /><Skeleton className="h-3.5 w-1/2" /><Skeleton className="mt-4 h-6 w-2/3" /></div>
        </div>
      ))}
    </SkeletonGroup>
  );
}
