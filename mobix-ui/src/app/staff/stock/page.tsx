"use client";
import { SearchX } from "lucide-react";
import { useState } from "react";
import { variantLabel } from "@/business/format";
import { isManager, LIMITS, LOW_STOCK } from "@/business/rules";
import { productService } from "@/business/services/catalogService";
import { searchStock, stockService } from "@/business/services/stockService";
import { FormButton } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { useSession } from "@/components/session";
import { StockBadge } from "@/components/stockBadge";
import { Empty, Load, PageHeader, SearchInput, TableCard } from "@/components/ui";

export default function StaffStockPage() {
  const manager = isManager(useSession().user);
  const [onlyLow, setOnlyLow] = useState(false);
  const [search, setSearch] = useState("");
  const stocks = useLoad(() => stockService.myBranch(onlyLow), String(onlyLow));
  const products = useLoad(async () => (manager ? productService.find() : null), String(manager));
  return (
    <>
      <PageHeader note="What your branch has now.">
        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-3 xl:w-auto">
          <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} label="Search by product, model, SKU or version" placeholder="Product, model or SKU" className="w-full sm:w-72" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} className="size-4 accent-brand" />Only low stock ({LOW_STOCK} or fewer)</label>
          {products.data && (
            <FormButton label="Add stock" title="Add stock" submit="Add stock" success="Stock added" onDone={stocks.reload} fields={[
              { name: "variantId", label: "Product and version", type: "select", options: products.data.flatMap((p) => p.variants.map((v) => ({ value: v.id, label: `${p.name} (${p.model}): ${variantLabel(v)}` }))) },
              { name: "quantity", label: "Units received", type: "number", min: 1, max: LIMITS.stock, hint: "Added to what your branch already has." },
            ]} onSubmit={(v) => stockService.add(v.number("variantId"), v.number("quantity"))} />
          )}
        </div>
      </PageHeader>
      <Load from={stocks}>
        {(all) => {
          const list = searchStock(all, search);
          if (!all.length) return <Empty title={onlyLow ? "Nothing is running low" : "Your branch has no stock yet"}>{!onlyLow && (manager ? "Add stock to start selling." : "Ask your branch manager to add stock.")}</Empty>;
          if (!list.length) return <Empty icon={SearchX} title="No products match">Try another word, or clear the search.</Empty>;
          return (
          <TableCard>
            <thead><tr><th>Product</th><th>Version</th><th>Stock</th><th>SKU</th>{manager && <th><span className="sr-only">Actions</span></th>}</tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td><div className="w-max max-w-44 break-words whitespace-normal sm:max-w-64"><p className="font-medium">{s.productName}</p><p className="text-muted">{s.productModel}</p></div></td><td>{variantLabel(s)}</td><td><p className="mb-1 font-medium tabular-nums">{s.quantity}</p><StockBadge quantity={s.quantity} /></td><td>{s.sku}</td>
                  {manager && <td className="text-right"><FormButton label="Correct count" variant="secondary" title={`Correct count: ${s.productName} (${variantLabel(s)})`} submit="Save count" success="Count saved" onDone={stocks.reload}
                    fields={[{ name: "quantity", label: "Units in stock", type: "number", value: s.quantity, min: 0, max: LIMITS.stock, hint: "Replaces the current count." }]} onSubmit={(v) => stockService.setQuantity(s, v.number("quantity"))} /></td>}
                </tr>
              ))}
            </tbody>
          </TableCard>
          );
        }}
      </Load>
    </>
  );
}
