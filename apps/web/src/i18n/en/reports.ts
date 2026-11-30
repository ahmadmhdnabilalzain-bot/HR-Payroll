import type { EnNamespace } from "../types";

/** Reports: a few real reports from the data. */
export const reports = {
  title: "Reports",
  askTitle: "Ask for a report",
  askSub: "Say what you want to see in plain words; the report that " +
    "matches opens with its filter set. Or pick one from the list.",
  sub: "Each report comes straight from this month's data. Download it " +
    "as a spreadsheet or print it.",
  loading: "Loading the report",
  csv: "Download CSV",
  print: "Print",
  hiddenCsv: "Show amounts to download",
  foot: "{count} rows.",
  summaryTitle: "Payroll summary",
  summaryBlurb: "This month's totals beside last month's.",
  summaryNote: "Totals are sums of the payslips, exactly.",
  deptTitle: "Cost by department",
  deptBlurb: "Monthly gross pay and headcount for each department.",
  deptNote: "Cost is monthly gross pay from this run.",
  natTitle: "Headcount by nationality",
  natBlurb: "How many people of each nationality work here.",
  natNote: "Headcount by nationality only, as of {date}. Not " +
    "confirmed yet.",
  docTitle: "Documents expiring",
  docBlurb: "Residence visas and Emirates IDs, soonest first.",
  docNote: "Tracked here: residence visas, labour cards, Emirates IDs, " +
    "passports, medical cover and the company's licences with an end " +
    "date on file. Contracts are not tracked yet. Days left are " +
    "counted from the report date. ID numbers stay masked in this " +
    "list and in the CSV.",
  filesTitle: "Salary file register",
  filesBlurb: "Every salary file made, with its people, amount and date.",
  filesNote: "{ThePayrollBank} checks each file again when it is uploaded.",
  colItem: "Item",
  colChange: "Change",
  inFile: "In the {salaryFile}",
  peopleInFile: "People in the {salaryFile}",
  colDept: "Department",
  colPeople: "People",
  colCost: "Gross cost",
  colShare: "Share",
  colNationality: "Nationality",
  total: "Total",
  colEmployee: "Employee",
  colDocument: "Document",
  colExpires: "Expires",
  colDaysLeft: "Days left",
  colStatus: "Status",
  expired: "Expired",
  within30: "Within 30 days",
  within90: "Within 90 days",
  valid: "Valid",
  colFile: "File",
  colMonth: "Month",
  colTotal: "Total",
  colDated: "Dated",
  fileDraft: "Draft, waiting for sign-off",
  fileReady: "Ready to upload (not confirmed by MOHRE or a bank test)",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { reports: typeof reports }
}
