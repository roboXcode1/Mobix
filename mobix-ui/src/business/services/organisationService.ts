import {
  branchRepository, companyRepository, dashboardRepository, employeeRepository,
} from "@/data/repositories/organisationRepository";
import { removeRecord } from "../errors";
import type { BranchInput, CompanyInput, Employee, EmployeeInput, ManagerInput, User } from "../models";
import { RuleError } from "../rules";

export const companyService = {
  list: () => companyRepository.list(),
  async save(id: number | null, input: CompanyInput) {
    if (id === null) await companyRepository.create(input);
    else await companyRepository.update(id, input);
  },
  async remove(id: number) {
    if ((await branchRepository.byCompany(id)).length) throw new RuleError("Delete or move this company's branches first.");
    await removeRecord(companyRepository.remove(id), "company");
  },
};

export const branchService = {
  list: () => branchRepository.list(),
  async save(id: number | null, input: BranchInput) {
    if (id === null) await branchRepository.create(input);
    else await branchRepository.update(id, input);
  },
  remove: (id: number) => removeRecord(branchRepository.remove(id), "branch"),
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
  manager: () => dashboardRepository.manager(),
};
