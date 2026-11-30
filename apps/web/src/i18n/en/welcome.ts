/** The opening: first load (HR, GM), #/welcome and the palette. */
export const welcome = {
  label: "The opening",
  skip: "Skip",
  s1Title: "Payroll, made clear.",
  s1Body: "One month of pay, from the first figure to {payrollBank} file.",
  s2Title: "Every number explained.",
  s2Body: "Open any figure on a payslip and see the working behind it.",
  s3Title: "Problems found before they cost you.",
  s3Body: "Missing and mistyped bank details are caught before the " +
    "{salaryFile} leaves.",
  s4Title: "One screen for every decision.",
  s4Body: "Pay runs, leave and expenses wait in one place, each for " +
    "the right person.",
  s5Title: "Built for the UAE.",
  s5Body: "Salary files, leave and end-of-service, worked out on " +
    "UAE rules as we read them.",
  open: "Open the demo",
  payslip: "Payslip",
  netPay: "Net pay",
  working: "How it was worked out",
  stopsPay: "Stops pay",
  fixed: "Bank details entered",
  ibanEnding: "IBAN ending {last}",
  checksOut: "Checks out",
  fileTotal: "{SalaryFile} total",
  heldIn: "{amount} held, now in the file",
  signedOff: "Signed off by {name}",
  signed: "Signed off",
  decisions: "Waiting for a decision",
  allNet: "Net pay this month",
};

declare module "../types" {
  interface EnCatalogParts { welcome: typeof welcome }
}
