"use client";
import { ArrowRight, MapPin, Phone, Smartphone, Store } from "lucide-react";
import Link from "next/link";
import { brandService, productService } from "@/business/services/catalogService";
import { branchService } from "@/business/services/organisationService";
import { HeroPhoto } from "@/components/heroPhoto";
import { useLoad } from "@/components/hooks";
import { FadeIn } from "@/components/motion";
import { ProductGrid } from "@/components/product";
import { Empty, LinkButton, Load } from "@/components/ui";

// The branches appear after loading, too late for the browser to jump to them by itself.
const showIfLinked = (section: HTMLElement | null) => { if (location.hash === "#branches") section?.scrollIntoView(); };

export default function HomePage() {
  const home = useLoad(async () => {
    const [products, brands, branches] = await Promise.all([productService.find(), brandService.find(), branchService.list()]);
    return { products, brands, branches };
  });
  return (
    <Load from={home}>
      {({ products, brands, branches }) => {
        if (!branches.length)
          return <Empty icon={Store} title="This showroom hasn't been set up yet">Add a company, a branch and the first manager to start.<br /><LinkButton href="/setup" className="mt-3">Set up Mobix</LinkButton></Empty>;
        return (
          <div className="space-y-16">
            <section className="hero-surface grid items-center overflow-hidden rounded-3xl text-white shadow-lift lg:min-h-[32rem] lg:grid-cols-[1fr_1.1fr]">
              <FadeIn className="min-w-0 p-7 sm:p-12 xl:p-16">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold"><Smartphone className="size-4 text-accent" aria-hidden="true" />Mobix mobile showroom</p>
                <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl xl:text-6xl">Find Your Next Smart Device</h1>
                <p className="mt-5 max-w-md text-lg text-white/80">Discover the latest smartphones and experience technology with Mobix.</p>
                <div className="mt-9 flex flex-wrap gap-3">
                  <LinkButton href="/products" className="min-h-12 px-6">Explore Phones<ArrowRight className="size-4" aria-hidden="true" /></LinkButton>
                  <LinkButton href="#branches" variant="secondary" className="min-h-12 px-6">Our Branches</LinkButton>
                </div>
              </FadeIn>
              <FadeIn delay={0.15} className="self-stretch px-4 pb-6 lg:flex lg:items-center lg:py-6"><HeroPhoto className="mx-auto max-h-[30rem] w-full" /></FadeIn>
            </section>
            {brands.length > 0 && (
              <section>
                <h2 className="section-title mb-5">Shop by brand</h2>
                <ul className="flex gap-3 overflow-x-auto pb-2">
                  {brands.map((b) => (
                    <li key={b.id} className="shrink-0">
                      <Link href={`/products?brandId=${b.id}`} className="flex items-center gap-3 rounded-full border border-line bg-surface py-2 pr-6 pl-2 font-semibold text-navy shadow-card transition hover:-translate-y-0.5 hover:border-brand hover:shadow-lift">
                        <span className="flex size-10 items-center justify-center rounded-full bg-navy text-white uppercase" aria-hidden="true">{b.name.charAt(0)}</span>{b.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <div className="mb-5 flex items-baseline justify-between gap-3"><h2 className="section-title">Latest phones</h2><Link href="/products" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">See all<ArrowRight className="size-4" aria-hidden="true" /></Link></div>
              {products.length ? <ProductGrid products={products.slice(0, 10)} /> : <Empty title="No phones listed yet">Check back soon.</Empty>}
            </section>
            <section id="branches" ref={showIfLinked} className="scroll-mt-24">
              <h2 className="section-title mb-5">Our branches</h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {branches.map((b) => (
                  <li key={b.id} className="rounded-2xl border border-line bg-surface p-5 shadow-card"><p className="flex items-center gap-2 font-semibold text-navy"><Store className="size-4 shrink-0 text-brand" aria-hidden="true" />{b.name}</p><p className="mt-2 flex gap-2 text-sm text-muted"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{b.address}</p><a href={`tel:${b.phone}`} className="mt-1 inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"><Phone className="size-4" aria-hidden="true" />{b.phone}</a></li>
                ))}
              </ul>
            </section>
          </div>
        );
      }}
    </Load>
  );
}
