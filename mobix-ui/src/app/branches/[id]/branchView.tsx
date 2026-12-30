"use client";
import { PackageOpen } from "lucide-react";
import { useParams } from "next/navigation";
import { productService, productsInBranch } from "@/business/services/catalogService";
import { branchService } from "@/business/services/organisationService";
import { BranchActions, BranchContact } from "@/components/branch";
import { useLoad } from "@/components/hooks";
import { ProductGrid, ProductGridSkeleton } from "@/components/product";
import { Breadcrumbs, EmptyState, LinkButton, Load, SectionHeader, Skeleton, SkeletonGroup } from "@/components/ui";

export function BranchView() {
  const id = Number(useParams<{ id: string }>().id);
  const branch = useLoad(() => branchService.get(id), id);
  const products = useLoad(() => productService.find());
  return (
    <>
      {branch.error && <h1 className="sr-only">Branch</h1>}
      <Breadcrumbs href="/branches" parent="Branches" current={branch.data?.name ?? "Branch"} />
      <Load from={branch} skeleton={<SkeletonGroup><Skeleton className="h-56 !rounded-2xl md:h-48" /></SkeletonGroup>}>
        {(b) => (
          <>
            <section className="rounded-2xl bg-paper p-6 md:p-8">
              <h1 className="section-title mb-4 break-words">{b.name}</h1>
              <BranchContact branch={b} />
              <BranchActions branch={b} className="mt-6" />
            </section>
            <section className="mt-12">
              <SectionHeader title="In stock at this branch" />
              <Load from={products} skeleton={<ProductGridSkeleton count={4} />}>
                {(all) => {
                  const here = productsInBranch(all, b.id);
                  return here.length ? <ProductGrid products={here} />
                    : <EmptyState icon={PackageOpen} title="Nothing in stock here right now">Other branches may have what you need.<br /><LinkButton href="/products" variant="secondary" className="mt-4">See all products</LinkButton></EmptyState>;
                }}
              </Load>
            </section>
          </>
        )}
      </Load>
    </>
  );
}
