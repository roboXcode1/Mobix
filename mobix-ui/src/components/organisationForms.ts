import type { Branch, BranchInput, Company, CompanyInput } from "@/business/models";
import { LIMITS } from "@/business/rules";
import type { FieldSpec, Values } from "./form";

const contact = (record?: { address: string; phone: string }): FieldSpec[] => [
  { name: "address", label: "Address", value: record?.address, maxLength: LIMITS.address },
  { name: "phone", label: "Phone", type: "tel", value: record?.phone, maxLength: LIMITS.phone },
];
export const companyFields = (c?: Company): FieldSpec[] => [
  { name: "name", label: "Company name", value: c?.name, maxLength: LIMITS.title }, ...contact(c),
  { name: "email", label: "Email", type: "email", value: c?.email, maxLength: LIMITS.email },
];
export const readCompany = (v: Values): CompanyInput => ({ name: v.text("name"), address: v.text("address"), phone: v.text("phone"), email: v.text("email") });

export const branchFields = (companies: Company[], b?: Branch): FieldSpec[] => [
  { name: "name", label: "Branch name", value: b?.name, maxLength: LIMITS.title }, ...contact(b),
  { name: "companyId", label: "Company", type: "select", value: b?.companyId ?? companies[0]?.id, options: companies.map((c) => ({ value: c.id, label: c.name })) },
];
export const readBranch = (v: Values): BranchInput => ({ name: v.text("name"), address: v.text("address"), phone: v.text("phone"), companyId: v.number("companyId") });
