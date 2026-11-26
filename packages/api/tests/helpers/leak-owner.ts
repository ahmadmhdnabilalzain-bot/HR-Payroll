/**
 * Plan 11's GET routes in the leak test: `{id}` kinds (existing kinds
 * where the id is a pay run or an employee) and query strings. Every
 * Plan 11 GET route is owner and hr only (mayView), except the payslip
 * PDF, which follows Plan 3's payslip scope.
 */
export const OWNER_ID_KIND: Record<string, string | null> = {
  getPayRunGate: "payRun",
  listContractSalaries: "employee",
};

export const OWNER_QUERY: Record<string, string> = {};
