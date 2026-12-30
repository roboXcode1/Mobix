"use client";
import { ArrowRight, Store } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { productService } from "@/business/services/catalogService";
import { branchService } from "@/business/services/organisationService";
import { BranchGrid, BranchGridSkeleton } from "@/components/branch";
import { useCatalog } from "@/components/catalogMenu";
import { CategoryIcon } from "@/components/categoryIcon";
import { useLoad } from "@/components/hooks";
import { ProductGrid, ProductGridSkeleton } from "@/components/product";
import { EmptyState, LinkButton, Load, SectionHeader, Skeleton, SkeletonGroup } from "@/components/ui";

const tile = "rounded-2xl border border-line bg-surface font-semibold text-navy transition-[box-shadow,border-color] duration-200 hover:border-brand hover:shadow-card";

function Hero() {
  return (
    <section className="grid items-center overflow-hidden rounded-3xl bg-tint lg:h-[440px] lg:grid-cols-2">
      <div className="min-w-0 px-6 pt-10 pb-4 md:px-12 lg:py-10 lg:pr-0 xl:pl-16">
        <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-navy lg:text-[3.5rem]">Electronics for every part of your day</h1>
        <p className="mt-4 max-w-md text-base text-muted lg:text-lg">Order online, or see it first at a branch near you.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <LinkButton href="/products" className="px-6">Shop products</LinkButton>
          <LinkButton href="/branches" variant="secondary" className="px-6">Find a branch</LinkButton>
        </div>
      </div>
      {/* PLACEHOLDER: swap for a licensed photo showing several kinds of device. */}
      <Image src="/images/hero-devices-placeholder.svg" alt="A laptop, tablet, phone, headphones and smartwatch" width={640} height={440} preload className="mx-auto w-full max-w-[560px] px-6 pb-6 lg:pb-0" />
    </section>
  );
}

export function HomeView() {
  const catalog = useCatalog();
  const products = useLoad(() => productService.find());
  const branches = useLoad(() => branchService.list());
  return (
    <div className="space-y-12 lg:space-y-20">
      <Hero />
      {catalog.data?.categories.length !== 0 && (
        <section>
          <SectionHeader title="Shop by category" />
          <Load from={catalog} skeleton={<SkeletonGroup className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-6">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-36 !rounded-2xl" />)}</SkeletonGroup>}>
            {({ categories }) => (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-6">
                {categories.map((c) => (
                  <li key={c.id} className="min-w-0">
                    <Link href={`/products?categoryId=${c.id}`} className={`flex h-full min-h-36 flex-col items-center justify-center gap-3 p-4 text-center text-sm ${tile}`}>
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-paper"><CategoryIcon name={c.name} className="size-7" /></span>
                      <span className="line-clamp-2 max-w-full break-words">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Load>
        </section>
      )}
      <section>
        <SectionHeader title="Latest products"><Link href="/products" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">See all<span className="sr-only"> products</span><ArrowRight className="size-4" aria-hidden="true" /></Link></SectionHeader>
        <Load from={products} skeleton={<ProductGridSkeleton />}>
          {(list) => list.length ? <ProductGrid products={list.slice(0, 8)} /> : <EmptyState title="No products listed yet">Check back soon.</EmptyState>}
        </Load>
      </section>
      {/* The category section already reports a failed load, so this one just waits. */}
      {!catalog.error && catalog.data?.brands.length !== 0 && (
        <section>
          <SectionHeader title="Shop by brand" />
          {catalog.data ? (
            <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
              {catalog.data.brands.map((b) => <li key={b.id} className="shrink-0"><Link href={`/products?brandId=${b.id}`} className={`flex min-h-12 max-w-60 items-center px-5 ${tile}`}><span className="truncate">{b.name}</span></Link></li>)}
            </ul>
          ) : <SkeletonGroup className="flex gap-3 overflow-hidden pb-2">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-32 shrink-0 !rounded-2xl" />)}</SkeletonGroup>}
        </section>
      )}
      <section>
        <SectionHeader title="Visit a branch">
          {!!branches.data?.length && <LinkButton href="/branches" variant="secondary">View all branches</LinkButton>}
        </SectionHeader>
        <Load from={branches} skeleton={<BranchGridSkeleton />}>
          {(list) => list.length ? <BranchGrid branches={list.slice(0, 3)} />
            : <EmptyState icon={Store} title="This store hasn't been set up yet">Add a company, a branch and the first manager to start.<br /><LinkButton href="/setup" className="mt-4">Set up Mobix</LinkButton></EmptyState>}
        </Load>
      </section>
    </div>
  );
}
