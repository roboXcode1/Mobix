"use client";
import Link from "next/link";
import { formatMoney } from "@/business/format";
import { brandService, productService } from "@/business/services/catalogService";
import { branchService } from "@/business/services/organisationService";
import { useLoad } from "@/components/hooks";
import { ProductGrid, ProductImage } from "@/components/product";
import { Empty, LinkButton, Load } from "@/components/ui";

export default function HomePage() {
  const home = useLoad(async () => {
    const [products, brands, branches] = await Promise.all([productService.find(), brandService.find(), branchService.list()]);
    return { products, brands, branches };
  });
  return (
    <Load from={home}>
      {({ products, brands, branches }) => {
        const featured = products.find((p) => p.isAvailable) ?? products[0];
        if (!branches.length)
          return <Empty title="This showroom hasn't been set up yet">Add a company, a branch and the first manager to start.<br /><LinkButton href="/setup" className="mt-3">Set up Mobix</LinkButton></Empty>;
        return (
          <div className="space-y-12">
            <section className="grid overflow-hidden rounded-lg bg-brand text-white md:grid-cols-2">
              <div className="flex flex-col justify-center p-8 sm:p-12">
                <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Your next phone, from a branch near you</h1>
                <p className="mt-4 max-w-md text-white/85">See what each branch has in stock, then order online.</p>
                <div className="mt-6"><LinkButton href="/products" variant="secondary">Browse phones</LinkButton></div>
              </div>
              {featured && (
                <Link href={`/products/${featured.id}`} className="relative block">
                  <ProductImage product={featured} className="h-72 md:h-[26rem]" />
                  <span className="absolute bottom-4 left-4 rounded-md bg-surface px-3 py-2 text-sm text-ink"><strong className="font-medium">{featured.name}</strong> {formatMoney(featured.price)}</span>
                </Link>
              )}
            </section>
            {brands.length > 0 && (
              <section>
                <h2 className="mb-4 text-xl font-semibold">Shop by brand</h2>
                <ul className="flex flex-wrap gap-2">
                  {brands.map((b) => <li key={b.id}><LinkButton variant="secondary" href={`/products?brandId=${b.id}`}>{b.name}</LinkButton></li>)}
                </ul>
              </section>
            )}
            <section>
              <div className="mb-4 flex items-baseline justify-between"><h2 className="text-xl font-semibold">Latest phones</h2><Link href="/products" className="text-sm text-brand hover:underline">See all</Link></div>
              {products.length ? <ProductGrid products={products.slice(0, 8)} /> : <Empty title="No phones listed yet">Check back soon.</Empty>}
            </section>
            <section>
              <h2 className="mb-4 text-xl font-semibold">Our branches</h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {branches.map((b) => (
                  <li key={b.id} className="border-l-4 border-sun pl-4"><p className="font-medium">{b.name}</p><p className="text-sm text-muted">{b.address}</p><a href={`tel:${b.phone}`} className="text-sm text-brand hover:underline">{b.phone}</a></li>
                ))}
              </ul>
            </section>
          </div>
        );
      }}
    </Load>
  );
}
