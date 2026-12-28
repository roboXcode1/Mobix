"use client";
import { branchService, companyService } from "@/business/services/organisationService";
import { FormButton } from "@/components/form";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { branchFields, companyFields, readBranch, readCompany } from "@/components/organisationForms";
import { ConfirmButton, Load, PageHeader, TableCard } from "@/components/ui";

function Organisation() {
  const page = useLoad(async () => {
    const [companies, branches] = await Promise.all([companyService.list(), branchService.list()]);
    return { companies, branches };
  });
  return (
    <Load from={page}>
      {({ companies, branches }) => (
        <>
          <PageHeader title="Company and branches" />
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Branches</h2>
            <FormButton label="Add branch" title="Add branch" submit="Add branch" success="Branch added" fields={branchFields(companies)} onSubmit={(v) => branchService.save(null, readBranch(v))} onDone={page.reload} /></div>
          <TableCard>
            <thead><tr><th>Name</th><th>Address</th><th>Phone</th><th>Company</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{branches.map((b) => (
              <tr key={b.id}><td className="font-medium">{b.name}</td><td>{b.address}</td><td>{b.phone}</td><td>{b.companyName}</td>
                <td><div className="flex justify-end gap-2">
                  <FormButton label="Edit" variant="secondary" title={`Edit ${b.name}`} submit="Save branch" success="Branch saved" fields={branchFields(companies, b)} onSubmit={(v) => branchService.save(b.id, readBranch(v))} onDone={page.reload} />
                  <ConfirmButton label="Delete" title={`Delete ${b.name}?`} message="A branch with employees, stock or orders can't be deleted." confirm="Delete branch" danger action={() => branchService.remove(b.id)} success="Branch deleted" onDone={page.reload} />
                </div></td></tr>
            ))}</tbody>
          </TableCard>
          <div className="mt-10 mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Companies</h2>
            <FormButton label="Add company" title="Add company" submit="Add company" success="Company added" fields={companyFields()} onSubmit={(v) => companyService.save(null, readCompany(v))} onDone={page.reload} /></div>
          <TableCard>
            <thead><tr><th>Name</th><th>Address</th><th>Phone</th><th>Email</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{companies.map((c) => (
              <tr key={c.id}><td className="font-medium">{c.name}</td><td>{c.address}</td><td>{c.phone}</td><td>{c.email}</td>
                <td><div className="flex justify-end gap-2">
                  <FormButton label="Edit" variant="secondary" title={`Edit ${c.name}`} submit="Save company" success="Company saved" fields={companyFields(c)} onSubmit={(v) => companyService.save(c.id, readCompany(v))} onDone={page.reload} />
                  <ConfirmButton label="Delete" title={`Delete ${c.name}?`} message="A company with branches can't be deleted." confirm="Delete company" danger action={() => companyService.remove(c.id)} success="Company deleted" onDone={page.reload} />
                </div></td></tr>
            ))}</tbody>
          </TableCard>
        </>
      )}
    </Load>
  );
}
export default function OrganisationPage() {
  return <Gate allow="manager"><Organisation /></Gate>;
}
