import { http } from "../http";
import type { Report, ReportPeriod } from "../types";

export const reportRepository = {
  get: (period: ReportPeriod, year: number, month: number) =>
    http.get<Report>(`/Report?period=${period}&year=${year}${period === "monthly" ? `&month=${month}` : ""}`),
};
