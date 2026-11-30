const ID = "7b1e0f84-0000-4000-8000-000000000d01";
const FILE = "7b1e0f84-0000-4000-8000-000000000d02";
const AT = "2026-11-30T08:00:00.000Z";

/** One valid example per file lifecycle response schema. */
export const FILE_LIFE_EXAMPLES: Record<string, unknown> = {
  FileLife: { payRunId: ID, fileId: FILE, fileName: "example.sif",
    total: "300.00", state: "returned",
    issued: { by: ID, at: AT },
    submitted: { by: ID, at: AT, channel: "sandbox",
      reference: "SBX-0123ABCD" },
    results: { by: ID, at: AT, paidCount: 1, returnedCount: 1,
      paid: "100.00", returned: "200.00", lines: [
        { line: 1, amount: "100.00", state: "paid", reason: "" },
        { line: 2, amount: "200.00", state: "returned",
          reason: "account closed" }] },
    reconciled: null, closed: null, returnedOpen: 1, refusedIssues: [] },
};
