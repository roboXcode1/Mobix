import { http } from "../http";
import type {
  Branch, BranchInput, Company, CompanyInput, CustomerDashboard, Employee, EmployeeDashboard, EmployeeInput, ManagerDashboard, ManagerInput, SalesDashboard,
} from "../types";

export const companyRepository = {
  list: () => http.get<Company[]>("/Company"),
  create: (input: CompanyInput) => http.post<Company>("/Company", input),
  update: (id: number, input: CompanyInput) => http.patch(`/Company/${id}`, input),
  remove: (id: number) => http.delete(`/Company/${id}`),
};

export const branchRepository = {
  list: () => http.get<Branch[]>("/Branch"),
  get: (id: number) => http.get<Branch>(`/Branch/${id}`),
  byCompany: (companyId: number) => http.get<Branch[]>(`/Branch/company/${companyId}`),
  create: (input: BranchInput) => http.post<Branch>("/Branch", input),
  update: (id: number, input: BranchInput) => http.patch(`/Branch/${id}`, input),
  remove: (id: number) => http.delete(`/Branch/${id}`),
};

export const employeeRepository = {
  me: () => http.get<Employee>("/Employee/me"),
  list: () => http.get<Employee[]>("/Employee"),
  create: (input: EmployeeInput) => http.post<Employee>("/Employee", input),
  updateDesignation: (id: number, designation: string) => http.patch(`/Employee/${id}/designation`, { designation }),
  remove: (id: number) => http.delete(`/Employee/${id}`),
  bootstrapManager: (input: ManagerInput) => http.post<{ employee: Employee }>("/Employee/bootstrap-manager", input),
};

export const dashboardRepository = {
  customer: () => http.get<CustomerDashboard>("/Dashboard/customer"),
  employee: () => http.get<EmployeeDashboard>("/Dashboard/employee"),
  sales: () => http.get<SalesDashboard>("/Dashboard/sales"),
  manager: () => http.get<ManagerDashboard>("/Dashboard/branch-manager"),
};
