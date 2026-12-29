"use client";
import { useRouter } from "next/navigation";
import { LIMITS } from "@/business/rules";
import { authService } from "@/business/services/authService";
import { branchService, companyService, employeeService } from "@/business/services/organisationService";
import { AuthShell } from "@/components/authShell";
import { Form } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { branchFields, companyFields, readBranch, readCompany } from "@/components/organisationForms";
import { useSession } from "@/components/session";
import { Load, PageHeader } from "@/components/ui";

export default function SetupPage() {
  const router = useRouter();
  const { setUser } = useSession();
  const page = useLoad(async () => {
    const [companies, branches] = await Promise.all([companyService.list(), branchService.list()]);
    return { companies, branches };
  });
  return (
    <AuthShell>
      <Load from={page}>
        {({ companies, branches }) => {
          const step = !companies.length ? 1 : !branches.length ? 2 : 3;
          return (
            <>
              <PageHeader title="Set up Mobix" note={`Step ${step} of 3: ${["add your company", "add your first branch", "create the first manager"][step - 1]}`} />
              <div className="mb-6 flex gap-2" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? "bg-brand" : "bg-line"}`} />)}</div>
              <div key={step}>
                {step === 1 && <Form submit="Add company" fields={companyFields()} onSubmit={async (v) => { await companyService.save(null, readCompany(v)); page.reload(); }} />}
                {step === 2 && <Form submit="Add branch" fields={branchFields(companies)} onSubmit={async (v) => { await branchService.save(null, readBranch(v)); page.reload(); }} />}
                {step === 3 && (
                  <Form submit="Create manager" success="Setup finished" fields={[
                    { name: "name", label: "Name", maxLength: LIMITS.name, autoComplete: "name" },
                    { name: "email", label: "Email", type: "email", maxLength: LIMITS.email, autoComplete: "email" },
                    { name: "phone", label: "Phone", type: "tel", maxLength: LIMITS.phone, optional: true, autoComplete: "tel" },
                    { name: "branchId", label: "Branch", type: "select", value: branches[0].id, options: branches.map((b) => ({ value: b.id, label: b.name })) },
                    { name: "password", label: "Password", type: "password", minLength: 6, hint: "At least 6 characters.", autoComplete: "new-password" },
                  ]} onSubmit={async (v) => {
                    await employeeService.createFirstManager({ name: v.text("name"), email: v.text("email"), phone: v.optional("phone"), branchId: v.number("branchId"), password: v.text("password") });
                    setUser(await authService.login(v.text("email"), v.text("password")));
                    router.replace("/staff");
                  }} />
                )}
              </div>
            </>
          );
        }}
      </Load>
    </AuthShell>
  );
}
