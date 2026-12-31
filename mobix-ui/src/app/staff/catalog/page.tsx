"use client";
import { useState } from "react";
import { LIMITS } from "@/business/rules";
import { brandService, categoryService } from "@/business/services/catalogService";
import { FormButton } from "@/components/form";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { Card, ConfirmButton, Load } from "@/components/ui";

function NameList({ title, what, service }: { title: string; what: string; service: typeof brandService }) {
  const [keyword, setKeyword] = useState("");
  const list = useLoad(() => service.find(keyword), keyword);
  const field = (value?: string) => [{ name: "name", label: "Name", value, maxLength: LIMITS.name }];
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2>
        <FormButton label={`Add ${what}`} title={`Add ${what}`} submit={`Add ${what}`} success={`Added ${what}`} fields={field()} onSubmit={(v) => service.save(null, v.text("name"))} onDone={list.reload} /></div>
      <input type="search" aria-label={`Search ${title.toLowerCase()}`} placeholder="Search" value={keyword} onChange={(e) => setKeyword(e.target.value)} className="control" />
      <Load from={list}>
        {(items) => items.length ? (
          <ul className="mt-3 divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 break-words">{i.name}</span>
                <span className="flex gap-2">
                  <FormButton label="Rename" variant="secondary" title={`Rename ${i.name}`} submit="Save name" success="Name saved" fields={field(i.name)} onSubmit={(v) => service.save(i.id, v.text("name"))} onDone={list.reload} />
                  <ConfirmButton label="Delete" title={`Delete ${i.name}?`} message={`A ${what} used by products can't be deleted.`} confirm={`Delete ${what}`} danger action={() => service.remove(i.id)} success={`Deleted ${what}`} onDone={list.reload} />
                </span></li>
            ))}
          </ul>
        ) : <p className="py-6 text-center text-sm text-muted">{keyword ? "Nothing matches." : "None yet."}</p>}
      </Load>
    </Card>
  );
}

export default function StaffCatalogPage() {
  return (
    <Gate allow="manager">
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <NameList title="Brands" what="brand" service={brandService} />
        <NameList title="Categories" what="category" service={categoryService} />
      </div>
    </Gate>
  );
}
