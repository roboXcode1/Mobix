import {
  branchRepository, companyRepository, dashboardRepository, employeeRepository,
} from "@/data/repositories/organisationRepository";
import type { Branch, BranchInput, CompanyInput, Employee, EmployeeInput, ManagerInput, User } from "../models";
import { requireId, RuleError } from "../rules";

export const companyService = {
  list: () => companyRepository.list(),
  async save(id: number | null, input: CompanyInput) {
    if (id === null) await companyRepository.create(input);
    else await companyRepository.update(id, input);
  },
  async remove(id: number) {
    if ((await branchRepository.byCompany(id)).length) throw new RuleError("Delete or move this company's branches first.");
    await companyRepository.remove(id);
  },
};

/** Matches a branch's name or address. */
export const filterBranches = (branches: Branch[], search: string) => {
  const wanted = search.toLowerCase().split(/\s+/).filter(Boolean);
  return branches.filter((b) => wanted.every((w) => `${b.name} ${b.address}`.toLowerCase().includes(w)));
};
export const directionsUrl = (branch: Branch) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${branch.name}, ${branch.address}`)}`;

export const branchService = {
  list: () => branchRepository.list(),
  async get(id: number) {
    requireId(id, "Branch");
    return branchRepository.get(id);
  },
  async save(id: number | null, input: BranchInput) {
    if (id === null) await branchRepository.create(input);
    else await branchRepository.update(id, input);
  },
  remove: (id: number) => branchRepository.remove(id),
};

function notYourself(employee: Employee, user: User | null) {
  if (employee.userId === user?.id) throw new RuleError("You can't change or remove your own manager record.");
}

export const employeeService = {
  me: () => employeeRepository.me(),
  list: () => employeeRepository.list(),
  create: (input: EmployeeInput) => employeeRepository.create(input),
  async updateDesignation(employee: Employee, designation: string, user: User | null) {
    notYourself(employee, user);
    await employeeRepository.updateDesignation(employee.id, designation);
  },
  async remove(employee: Employee, user: User | null) {
    notYourself(employee, user);
    await employeeRepository.remove(employee.id);
  },
  createFirstManager: (input: ManagerInput) => employeeRepository.bootstrapManager(input),
};

export const dashboardService = {
  customer: () => dashboardRepository.customer(),
  employee: () => dashboardRepository.employee(),
  sales: () => dashboardRepository.sales(),
  manager: () => dashboardRepository.manager(),
};
