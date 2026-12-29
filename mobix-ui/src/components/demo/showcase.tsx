"use client";
import { Eye, FlaskConical, ImageOff } from "lucide-react";
import { useState } from "react";
import { CardGrid, ShowcaseCard } from "../showcaseCard";
import { Button, Dialog, Empty } from "../ui";
import { DEMO_CATEGORIES, DEMO_PRODUCTS, findDemo, type DemoCategory, type DemoProduct } from "./catalog";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function Photo({ product, className = "" }: { product: DemoProduct; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`flex items-center justify-center overflow-hidden ${product.dark ? "bg-black" : "bg-white"} ${className}`}>
      {failed ? (
        <span className="flex flex-col items-center gap-2 text-xs text-muted"><ImageOff className="size-6" aria-hidden="true" />Photo unavailable</span>
      ) : (
        // Sample photos come from several hosts, so next/image's host allow-list doesn't fit here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image} alt={product.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)}
          className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105" />
      )}
    </div>
  );
}

function Price({ product }: { product: DemoProduct }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-lg font-bold text-navy tabular-nums">{usd.format(product.price)}</span>
      {product.was && <s className="text-sm text-muted tabular-nums"><span className="sr-only">Was </span>{usd.format(product.was)}</s>}
    </span>
  );
}

function DemoCard({ product, onView }: { product: DemoProduct; onView: () => void }) {
  return (
    <ShowcaseCard brand={product.brand} name={product.name} category={product.category} price={<Price product={product} />}
      image={<Photo product={product} className="aspect-[6/5]" />}
      badges={<>
        <span className="absolute top-3 left-3 rounded-full bg-warning-tint px-2.5 py-1 text-xs font-semibold text-warning">Sample</span>
        {product.was && <span className="absolute top-3 right-3 rounded-full bg-danger px-2.5 py-1 text-xs font-semibold text-white">-{Math.round((1 - product.price / product.was) * 100)}%</span>}
      </>}>
      <Button variant="secondary" className="mt-3 w-full" aria-label={`View details of ${product.name}`} onClick={onView}><Eye className="size-4" aria-hidden="true" />View details</Button>
    </ShowcaseCard>
  );
}

/** Sample electronics, kept apart from the showroom's real stock. */
export function DemoShowcase({ keyword, brand, category, tiles }: { keyword?: string; brand?: string; category?: string; tiles?: boolean }) {
  const [picked, setPicked] = useState<DemoCategory | "">("");
  const [open, setOpen] = useState<DemoProduct | null>(null);
  const list = findDemo({ keyword, brand, category: picked || category });

  return (
    <section aria-labelledby="demo-title">
      <div className="mb-5">
        <h2 id="demo-title" className="text-2xl font-bold tracking-tight text-navy">Electronics showcase</h2>
        <p className="mt-2 flex gap-2 rounded-xl bg-warning-tint px-3.5 py-2.5 text-sm text-warning">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Sample products for demonstration. They are not showroom stock, can&apos;t be ordered, and prices are examples.
        </p>
      </div>

      {tiles && (
        <ul className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {DEMO_CATEGORIES.map((name) => (
            <li key={name}>
              <button type="button" aria-pressed={picked === name} onClick={() => setPicked(picked === name ? "" : name)}
                className="group block w-full overflow-hidden rounded-2xl border border-line bg-surface text-center shadow-card transition hover:-translate-y-1 hover:shadow-lift aria-pressed:border-brand aria-pressed:ring-2 aria-pressed:ring-brand">
                <Photo product={DEMO_PRODUCTS.find((p) => p.category === name)!} className="aspect-square" />
                <span className="block border-t border-line px-2 py-2 text-sm font-semibold text-navy">{name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {list.length ? (
        <CardGrid>
          {list.map((p) => <DemoCard key={p.name} product={p} onView={() => setOpen(p)} />)}
        </CardGrid>
      ) : <Empty title="No sample products match" />}

      {open && (
        <Dialog title={open.name} onClose={() => setOpen(null)}>
          <Photo product={open} className="aspect-[4/3] rounded-xl border border-line" />
          <p className="mt-4 text-xs font-semibold tracking-wide text-brand uppercase">{open.brand}, {open.category}</p>
          <p className="mt-2 text-sm">{open.description}</p>
          <div className="mt-3"><Price product={open} /></div>
          <p className="mt-3 text-xs text-muted">Sample product, not for sale. Image: <a className="underline" href={open.source.url} target="_blank" rel="noreferrer">{open.source.label}</a></p>
          <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={() => setOpen(null)}>Close</Button></div>
        </Dialog>
      )}
    </section>
  );
}
