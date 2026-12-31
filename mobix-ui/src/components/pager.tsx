import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui";

const PAGE_SIZE = 10;

/** One page of a list. The list can get shorter than the wanted page, after a delete for example. */
export function pageOf<T>(list: T[], wanted: number) {
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(wanted, pages);
  const start = (page - 1) * PAGE_SIZE;
  return { page, pages, start, total: list.length, shown: list.slice(start, start + PAGE_SIZE) };
}

/** Hidden while everything fits on one page. */
export function Pager({ at: { page, pages, start, total, shown }, onPage }: { at: ReturnType<typeof pageOf>; onPage: (page: number) => void }) {
  if (pages === 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted tabular-nums">{start + 1} to {start + shown.length} of {total}</p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" aria-label="Previous page" className="!px-3" disabled={page === 1} onClick={() => onPage(page - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
        <span className="px-1 tabular-nums">Page {page} of {pages}</span>
        <Button variant="secondary" aria-label="Next page" className="!px-3" disabled={page === pages} onClick={() => onPage(page + 1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
      </div>
    </nav>
  );
}
