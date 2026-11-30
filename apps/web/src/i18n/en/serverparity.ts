import type { EnNamespace } from "../types";

/** The pay run's "Computed from stored records" check line. */
export const serverparity = {
  label: "Computed from stored records",
  matches: "Matches the server figures: net",
  differs: "Differs from the server figures: net differs by",
  checked: "{count} people checked, one by one.",
  someDiffer: "{count} people differ.",
  explainLink: "How this was checked",
  deltaTitle: "People whose figure differs",
  deltaScreen: "This screen",
  deltaServer: "Server",
  missing: "not on the server run",
  expTitle: "Server check of the pay run",
  expSubject: "Whole pay run",
  expSummaryOk: "The server worked out the same net pay for everyone from " +
    "the stored records.",
  expSummaryDiff: "The server worked out a different net pay for some " +
    "people. They are listed below.",
  expResult: "Server net pay",
  inServer: "Net pay, server run",
  inScreen: "Net pay, this screen",
  inPeople: "People compared",
  inPeopleWords: "{count} people",
  fromServer: "Server computation from stored records",
  fromScreen: "This pay run",
  fromBoth: "Both computations",
  rule: "The server works out each person's pay from the stored salary, " +
    "leave, overtime and deductions with the same pay rules as this screen. " +
    "Each person's net is compared to the fil.",
  stepServer: "Server net pay, all people",
  stepScreen: "Net pay on this screen",
  stepDiff: "Difference",
  notComputed: "A payment file is not made by this check. Reimbursements " +
    "are outside net pay.",
  scope: "UAE mainland rules",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { serverparity: typeof serverparity }
}
