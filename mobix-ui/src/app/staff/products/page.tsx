"use client";
import { formatMoney } from "@/business/format";
import type { NamedItem, Product } from "@/business/models";
import { LIMITS } from "@/business/rules";
import { brandService, categoryService, productService } from "@/business/services/catalogService";
import { FormButton, type FieldSpec, type Values } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { ConfirmButton, Empty, LinkButton, Load, PageHeader, TableCard } from "@/components/ui";

const choices = (items: NamedItem[]) => items.map((i) => ({ value: i.id, label: i.name }));
const fieldsFor = (brands: NamedItem[], categories: NamedItem[], p?: Product): FieldSpec[] => [
  { name: "name", label: "Name", value: p?.name, maxLength: LIMITS.title },
  { name: "model", label: "Model", value: p?.model, maxLength: LIMITS.model },
  { name: "price", label: "Price", type: "number", value: p?.price, min: 0.01, max: LIMITS.price, step: 0.01 },
  { name: "phoneBrandId", label: "Brand", type: "select", value: p?.phoneBrandId, options: choices(brands) },
  { name: "categoryId", label: "Category", type: "select", value: p?.categoryId, options: choices(categories) },
  { name: "imageUrl", label: "Image link", type: "url", value: p?.imageUrl, maxLength: LIMITS.imageUrl, optional: true },
  { name: "description", label: "Description", type: "textarea", value: p?.description, maxLength: LIMITS.description, optional: true },
];
const save = (id: number | null) => (v: Values) => productService.save(id, {
  name: v.text("name"), model: v.text("model"), price: v.number("price"), phoneBrandId: v.number("phoneBrandId"),
  categoryId: v.number("categoryId"), imageUrl: v.optional("imageUrl"), description: v.optional("description"),
});

export default function StaffProductsPage() {
  const page = useLoad(async () => {
    const [products, brands, categories] = await Promise.all([productService.find(), brandService.find(), categoryService.find()]);
    return { products, brands, categories };
  });
  return (
    <Load from={page}>
      {({ products, brands, categories }) => {
        const ready = brands.length > 0 && categories.length > 0;
        return (
          <>
            <PageHeader title="Products">{ready && <FormButton label="Add product" title="Add product" submit="Add product" success="Product added" fields={fieldsFor(brands, categories)} onSubmit={save(null)} onDone={page.reload} />}</PageHeader>
            {!ready ? <Empty title="Add a brand and a category first"><LinkButton href="/staff/catalog" className="mt-2">Brands and categories</LinkButton></Empty>
              : !products.length ? <Empty title="No products yet" /> : (
              <TableCard>
                <thead><tr><th>Phone</th><th>Brand</th><th>Category</th><th className="num">Price</th><th className="num">All branches</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td><span className="font-medium">{p.name}</span> <span className="block text-muted">{p.model}</span></td><td>{p.phoneBrandName}</td><td>{p.categoryName}</td><td className="num">{formatMoney(p.price)}</td><td className="num">{p.totalAvailableStock}</td>
                      <td><div className="flex justify-end gap-2">
                        <FormButton label="Edit" variant="secondary" title={`Edit ${p.name}`} submit="Save product" success="Product saved" fields={fieldsFor(brands, categories, p)} onSubmit={save(p.id)} onDone={page.reload} />
                        <ConfirmButton label="Delete" title={`Delete ${p.name}?`} message="Products with stock, orders or carts can't be deleted." confirm="Delete product" danger action={() => productService.remove(p.id)} success="Product deleted" onDone={page.reload} />
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </TableCard>
            )}
          </>
        );
      }}
    </Load>
  );
}
