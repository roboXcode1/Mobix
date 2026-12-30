"use client";
import { MapPinOff, Search, Store } from "lucide-react";
import { useState } from "react";
import { branchService, filterBranches } from "@/business/services/organisationService";
import { BranchGrid, BranchGridSkeleton } from "@/components/branch";
import { useLoad } from "@/components/hooks";
import { Button, EmptyState, Input, Load, SectionHeader } from "@/components/ui";

export function BranchesView() {
  const branches = useLoad(() => branchService.list());
  const [search, setSearch] = useState("");
  const found = branches.data && filterBranches(branches.data, search);
  return (
    <>
      <SectionHeader as="h1" title="Find a Mobix branch" note={<span role="status">{found ? `${found.length} ${found.length === 1 ? "branch" : "branches"}` : branches.error ? "" : "Loading branches…"}</span>}>
        <div role="search" aria-label="Branches" className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search branches by name or area" placeholder="Search by name or area" className="!pl-10" />
        </div>
      </SectionHeader>
      <h2 className="sr-only">Results</h2>
      <Load from={branches} skeleton={<BranchGridSkeleton />}>
        {(all) => found?.length ? <BranchGrid branches={found} />
          : !all.length ? <EmptyState icon={Store} title="No branches yet">Check back soon.</EmptyState>
          : <EmptyState icon={MapPinOff} title="No branch matches your search">Try another name or area.<br /><Button variant="secondary" className="mt-4" onClick={() => setSearch("")}>Show all branches</Button></EmptyState>}
      </Load>
    </>
  );
}
