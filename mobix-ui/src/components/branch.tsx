import { MapPin, Navigation, Phone } from "lucide-react";
import Link from "next/link";
import type { Branch } from "@/business/models";
import { directionsUrl } from "@/business/services/organisationService";
import { LinkButton, Skeleton, SkeletonGroup } from "./ui";

export function BranchContact({ branch }: { branch: Branch }) {
  return (
    <address className="space-y-2 text-muted not-italic">
      <p className="flex gap-2.5"><MapPin className="mt-1 size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{branch.address}</span></p>
      <p className="flex gap-2.5"><Phone className="mt-1 size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{branch.phone}</span></p>
    </address>
  );
}

export function BranchActions({ branch, className = "" }: { branch: Branch; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <LinkButton href={directionsUrl(branch)} target="_blank" rel="noopener noreferrer" aria-label={`Get directions to ${branch.name} (opens Google Maps)`}><Navigation className="size-4" aria-hidden="true" />Get directions</LinkButton>
      <LinkButton href={`tel:${branch.phone.replace(/[^\d+]/g, "")}`} variant="secondary" aria-label={`Call ${branch.name}`}><Phone className="size-4" aria-hidden="true" />Call</LinkButton>
    </div>
  );
}

export function BranchCard({ branch }: { branch: Branch }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-shadow duration-200 hover:shadow-card">
      <h3 className="mb-3 font-semibold break-words text-navy"><Link href={`/branches/${branch.id}`} className="hover:text-brand">{branch.name}</Link></h3>
      <BranchContact branch={branch} />
      <BranchActions branch={branch} className="mt-auto pt-5" />
    </article>
  );
}

const gridClass = "grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3";
export function BranchGrid({ branches }: { branches: Branch[] }) {
  return <ul className={gridClass}>{branches.map((b) => <li key={b.id} className="min-w-0"><BranchCard branch={b} /></li>)}</ul>;
}
export function BranchGridSkeleton() {
  return (
    <SkeletonGroup className={gridClass}>
      {[1, 2, 3].map((i) => <div key={i} className="space-y-3 rounded-2xl border border-line p-5"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-5" /><Skeleton className="h-5 w-1/2" /><Skeleton className="mt-6 h-11 w-3/4 !rounded-xl" /></div>)}
    </SkeletonGroup>
  );
}
