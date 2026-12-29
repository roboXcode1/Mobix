"use client";
import { useState } from "react";
import { variantLabel } from "@/business/format";
import { LIMITS, LOW_STOCK } from "@/business/rules";
import { productService } from "@/business/services/catalogService";
import { stockService } from "@/business/services/stockService";
import { FormButton } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { Empty, Load, PageHeader, TableCard } from "@/components/ui";

export default function StaffStockPage() {
  const [onlyLow, setOnlyLow] = useState(false);
  const stocks = useLoad(() => stockService.myBranch(onlyLow), String(onlyLow));
  const products = useLoad(() => productService.find());
  return (
    <>
      <PageHeader title="Branch stock">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} className="size-4 accent-brand" />Only low stock ({LOW_STOCK} or fewer)</label>
          {products.data && (
            <FormButton label="Add stock" title="Add stock" submit="Add stock" success="Stock added" onDone={stocks.reload} fields={[
              { name: "variantId", label: "Phone and version", type: "select", options: products.data.flatMap((p) => p.variants.map((v) => ({ value: v.id, label: `${p.name} (${p.model}): ${variantLabel(v)}` }))) },
              { name: "quantity", label: "Units received", type: "number", min: 1, max: LIMITS.stock, hint: "Added to what your branch already has." },
            ]} onSubmit={(v) => stockService.add(v.number("variantId"), v.number("quantity"))} />
          )}
        </div>
      </PageHeader>
      <Load from={stocks}>
        {(list) => list.length ? (
          <TableCard>
            <thead><tr><th>Phone</th><th>Model</th><th>Version</th><th>SKU</th><th className="num">In stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.productName}</td><td>{s.productModel}</td><td>{variantLabel(s)}</td><td>{s.sku}</td><td className={`num ${s.quantity <= LOW_STOCK ? "font-semibold text-danger" : ""}`}>{s.quantity}</td>
                  <td className="text-right"><FormButton label="Correct count" variant="secondary" title={`Correct count: ${s.productName} (${variantLabel(s)})`} submit="Save count" success="Count saved" onDone={stocks.reload}
                    fields={[{ name: "quantity", label: "Units in stock", type: "number", value: s.quantity, min: 0, max: LIMITS.stock, hint: "Replaces the current count." }]} onSubmit={(v) => stockService.setQuantity(s, v.number("quantity"))} /></td>
                </tr>
              ))}
            </tbody>
          </TableCard>
        ) : <Empty title={onlyLow ? "Nothing is running low" : "Your branch has no stock yet"}>{!onlyLow && "Add stock to start selling."}</Empty>}
      </Load>
    </>
  );
}
