"use client";
import { LIMITS, MANAGER } from "@/business/rules";
import { employeeService } from "@/business/services/organisationService";
import { FormButton } from "@/components/form";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { useSession } from "@/components/session";
import { ConfirmButton, Load, PageHeader, TableCard } from "@/components/ui";

function Employees() {
  const { user } = useSession();
  const employees = useLoad(() => employeeService.list());
  return (
    <>
      <PageHeader title="Employees" note="People who work at your branch.">
        <FormButton label="Add employee" title="Add employee" submit="Add employee" success="Employee added" onDone={employees.reload} fields={[
          { name: "name", label: "Name", maxLength: LIMITS.name },
          { name: "email", label: "Email", type: "email", maxLength: LIMITS.email, autoComplete: "off" },
          { name: "phone", label: "Phone", type: "tel", maxLength: LIMITS.phone, optional: true },
          { name: "designation", label: "Job title", value: "Sales Employee", maxLength: LIMITS.designation, hint: `"${MANAGER}" gives full manager access.` },
          { name: "password", label: "Starting password", type: "password", minLength: 6, autoComplete: "new-password", hint: "They can change it on their account page." },
        ]} onSubmit={(v) => employeeService.create({ name: v.text("name"), email: v.text("email"), phone: v.optional("phone"), designation: v.text("designation"), password: v.text("password") })} />
      </PageHeader>
      <Load from={employees}>
        {(list) => (
          <TableCard>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Job title</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id}>
                  <td className="font-medium">{e.name}{e.userId === user?.id && <span className="font-normal text-muted"> (you)</span>}</td><td>{e.email}</td><td>{e.phone ?? "None"}</td><td>{e.designation}</td>
                  <td>{e.userId !== user?.id && (
                    <div className="flex justify-end gap-2">
                      <FormButton label="Change title" variant="secondary" title={`Change title: ${e.name}`} submit="Save title" success="Job title saved" onDone={employees.reload}
                        fields={[{ name: "designation", label: "Job title", value: e.designation, maxLength: LIMITS.designation, hint: `"${MANAGER}" gives full manager access..` }]}
                        onSubmit={(v) => employeeService.updateDesignation(e, v.text("designation"), user)} />
                      <ConfirmButton label="Remove" title={`Remove ${e.name}?`} message="They lose their branch and the staff area. You can add them again later with the same email." confirm="Remove employee" danger action={() => employeeService.remove(e, user)} success="Employee removed" onDone={employees.reload} />
                    </div>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </TableCard>
        )}
      </Load>
    </>
  );
}
export default function EmployeesPage() {
  return <Gate allow="manager"><Employees /></Gate>;
}
