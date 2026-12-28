"use client";
import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/business/format";
import type { Product } from "@/business/models";

const BACKS = ["#0b5d4e", "#28476f", "#8a4b2f", "#4d4a6b", "#7a6a2c", "#3a5a40"];

/** The product photo, or a drawn phone coloured by brand when there's no working image. */
export function ProductImage({ product, className = "" }: { product: Product; className?: string }) {
  const [failed, setFailed] = useState("");
  const src = product.imageUrl;
  return (
    <div className={`flex items-center justify-center overflow-hidden bg-tint ${className}`}>
      {src && failed !== src ? (
        // Images can come from any host, so next/image's host allow-list doesn't fit here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={product.name} className="h-full w-full object-contain p-4" onError={() => setFailed(src)} />
      ) : (
        <svg viewBox="0 0 120 180" className="h-[78%]" role="img" aria-label={`${product.name}, no photo`}>
          <rect x="22" y="8" width="76" height="164" rx="13" fill={BACKS[product.phoneBrandId % BACKS.length]} />
          <rect x="30" y="16" width="32" height="42" rx="9" fill="#fff" fillOpacity=".16" />
          <circle cx="46" cy="28" r="7.5" fill="#14201d" /><circle cx="46" cy="46" r="7.5" fill="#14201d" />
          <circle cx="72" cy="24" r="3" fill="#f4b63f" />
        </svg>
      )}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`} className="group flex flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-brand">
      <ProductImage product={product} className="h-44 sm:h-52" />
      <div className="flex flex-1 flex-col p-4">
        <p className="text-sm text-muted">{product.phoneBrandName}</p>
        <h3 className="font-medium break-words group-hover:text-brand">{product.name}</h3>
        <p className="text-sm break-words text-muted">{product.model}</p>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-3">
          <span className="font-semibold tabular-nums">{formatMoney(product.price)}</span>
          <span className={`text-sm ${product.isAvailable ? "text-brand" : "text-danger"}`}>{product.isAvailable ? "In stock" : "Out of stock"}</span>
        </div>
      </div>
    </Link>
  );
}
export function ProductGrid({ products }: { products: Product[] }) {
  return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}
