/**
 * Plan 11's GET routes in the leak test: `{id}` kinds (existing kinds
 * where the id is a pay run or an employee) and query strings. Every
 * Plan 11 GET route is owner and hr only (mayView), except the payslip
 * PDF, which follows Plan 3's payslip scope.
 */
export const OWNER_ID_KIND: Record<string, string | null> = {
  getPayRunGate: "payRun",
  listContractSalaries: "employee",
  listDeadlines: null,
  downloadDeadlinesIcs: null,
  listFilings: null,
  getComplianceScore: null,
  downloadPayslipPdf: "payslip",
  listVerificationKeys: null,
};

export const OWNER_QUERY: Record<string, string> = {
  listDeadlines: "?from=2026-01-01&to=2026-12-31",
  downloadDeadlinesIcs: "?from=2026-01-01&to=2026-12-31",
  listFilings: "?year=2026",
};
