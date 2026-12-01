import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROUTES } from "@payroll/contract";
import { describe, expect, it } from "vitest";

/**
 * SEC-005: "the server checks the second step" is proven here. The web
 * demo's second step (apps/web/src/second-step) is a labelled test code;
 * the real check is the server's recent-MFA rule (auth/guard.ts,
 * MFA_RECENT_MINUTES). Every money or bank route below either carries
 * `mfa` and `recentMfa` in its contract, or is guarded in its handler,
 * or is listed with the reason it needs neither. A new money route that
 * is in none of the three lists fails the sweep.
 */
const CONTRACT = join(import.meta.dirname, "..", "..", "contract", "src");
const SRC = join(import.meta.dirname, "..", "src");
const read = (...p: string[]): string => readFileSync(join(...p), "utf8");
const sources = readdirSync(CONTRACT).filter((f) => f.startsWith("routes-")
  && f.endsWith(".ts")).map((f) => read(CONTRACT, f)).join("\n");

/** The text of one route's declaration in the contract sources. */
function declaration(id: string): string {
  const at = sources.indexOf(`id: "${id}"`);
  expect(at, id).toBeGreaterThan(-1);
  const end = sources.indexOf("}),", at);
  return sources.slice(at, end);
}

/** Guarded by the contract: `mfa: true, recentMfa: true`. */
const GUARDED: Record<string, string> = {
  approvePayRun: "signs off a pay run",
  putEmployeeBank: "changes where pay goes (bank detail change)",
  getEmployeeBank: "reads a full bank detail",
  putEmployeeSalary: "changes pay",
  signOffAccountCorrection: "signs off a bank account correction",
  putPayRunChain: "changes who signs off a pay run",
  putOtherPaymentChain: "changes who signs off an other payment",
  putPaymentChannel: "changes how pay is sent",
  submitPayment: "sends the issued file",
  downloadSifFile: "downloads the salary file",
  downloadSalaryFile: "downloads the salary file",
  signOffMonthEnd: "signs off a month-end",
  bookMonthEnd: "books a month-end",
  postJournalDraft: "posts a journal by hand",
  repostPostingSource: "reposts a posting source",
  signOffPostingRule: "signs off a posting rule",
  setAccrualMethod: "changes how accruals are made",
  pinPostingWorker: "pins the posting worker",
  putApprovalChain: "changes an approval chain",
  decideOffer: "signs off an offer, which fixes pay",
};

/** Guarded in the handler: [route id, file, text that must appear]. */
const IN_HANDLER: [string, string, string[]][] = [
  ["signOffPayRun", "payroll/chain.ts",
    ["mfaStepUp", "checkRecentMfa"]],
  ["approveStep", "approvals/decide.ts",
    ["stepUpOf", "MFA_RECENT_REQUIRED"]],
  // Different person at each step (SOD_VIOLATION); the last step needs a
  // recent code, set by the chain (putOtherPaymentChain refuses a chain
  // whose last step has none).
  ["signOffOtherPayment", "otherpay/flow.ts",
    ["SOD_VIOLATION", "mfaStepUp", "checkRecentMfa"]],
];

/** Money routes that need no recent code, each with its reason. */
const UNGUARDED: Record<string, string> = {
  createPayRun: "a draft: nothing is paid until sign-off",
  voidPayRun: "voids a draft; a signed-off run is final",
  generateSif: "makes a file; downloading it is guarded",
  generateSalaryFile: "makes a file; downloading it is guarded",
  declineAccountCorrection: "a decline moves no money; needs mfa",
  requestAccountCorrection: "a request; sign-off is guarded",
  createExpenseCategory: "a category list, no amount",
  updateExpenseCategory: "a category list, no amount",
  putExpensePolicy: "a policy limit; claims need sign-off",
  createExpenseClaim: "a draft claim",
  updateExpenseClaim: "a draft claim",
  submitExpenseClaim: "asks for sign-off",
  cancelExpenseClaim: "takes a claim back",
  createOffer: "a draft offer; its decision is guarded",
  recordOfferResponse: "records a reply; no pay is set",
  withdrawOffer: "takes an offer back",
  hireFromOffer: "follows a guarded decision",
  computeExitSettlement: "a computation; no payment is made",
  createJournalDraft: "a draft; posting is guarded",
  requestPeriodClose: "a request; the sign-off is a step-up in the " +
    "ledger handler (assertStepUp)",
  anchorLedgerHead: "anchors an existing hash",
  runPosting: "posts by rule; the rules are signed off with a step-up",
  rejectStep: "a decline moves no money",
  returnStep: "sends a request back; moves no money",
  proposePostingRule: "a proposal; sign-off is guarded",
  createSupplier: "a draft supplier; its bank is signed off by a second " +
    "person",
  requestSupplierBankChange: "a request; a second person signs it off",
  recordSupplierVerification: "records a check",
  createBill: "a draft bill",
  createBillFromReading: "a draft bill",
  createBillFromXml: "a draft bill",
  updateBill: "a draft bill",
  submitBill: "asks for sign-off",
  proposePaymentBatch: "a proposal; sign-off is by a second person",
  prepareMonthEnd: "a preparation; sign-off is guarded",
  declineMonthEnd: "a decline moves no money",
  prepareExpenseSchedule: "a preparation",
  decideExpenseSchedule: "the decision goes through the approvals step-up",
  setExpenseGroupAccount: "a mapping, audited, needs manage-coa; no money",
  putSupplierThresholdSettings: "a company setting, audited; no money",
  putBillFieldReview: "an append-only review mark, audited; no money",
  recordExitSettlementSignature: "records a signed document; no money",
  undoExitSettlementSignature: "undoes a record; no money moves",
  createPayCorrection: "a draft correction; its sign-off is a different " +
    "person with a recent code on the last step (pay-corrections.ts)",
  createOtherPayment: "a draft; sign-off is by other people (see " +
    "signOffOtherPayment)",
  declineOtherPayment: "a decline moves no money; a different person " +
    "at the step, by role or grant",
  voidOtherPayment: "voids a draft only; nothing is posted before sign-off",
  recordOtherPayment: "records a reference after sign-off; refused for " +
    "the final signer (SOD_VIOLATION); moves no money itself",
  attachOtherPaymentStatementLine: "a statement check; refused for the " +
    "person who recorded the payment (SOD_VIOLATION)",
  issueFile: "hands over a file already signed off; refused for anyone " +
    "who checked or signed the run; sending is guarded (submitPayment)",
  recordFileResult: "records the institution's reply to an issued and " +
    "sent file; reconciling it is by a second person",
  reconcileFile: "the statement match; refused for who recorded the " +
    "results (SOD_VIOLATION)",
  closeFile: "closes a reconciled file; refused for who issued it",
  recordProPayment: "records that a payment was made; moves no money",
};

const MONEY = new RegExp("bank|salary|payment|pay-run|sif|payables|" +
  "journal|ledger|account-corrections|settlement|expense|offers|" +
  "approvals|approval-chains|payslips");

describe("the server asks for a recent code on money routes", () => {
  it("scans the real route sources", () => {
    expect(sources).toContain("recentMfa: true");
    expect(ROUTES.length).toBeGreaterThan(300);
  });

  for (const [id, why] of Object.entries(GUARDED)) {
    it(`${id} needs mfa and a recent code (${why})`, () => {
      const r = ROUTES.find((x) => x.id === id);
      expect(r, id).toBeDefined();
      expect([r?.mfa, r?.recentMfa]).toEqual([true, true]);
      expect(declaration(id)).toMatch(/mfa: true/);
      expect(declaration(id)).toMatch(/recentMfa: true/);
    });
  }

  for (const [id, file, texts] of IN_HANDLER) {
    it(`${id} is checked in its handler (${file})`, () => {
      expect(ROUTES.some((x) => x.id === id)).toBe(true);
      const text = read(SRC, file);
      for (const t of texts) expect(text, t).toContain(t);
    });
  }

  it("the guard runs for every route that declares it", () => {
    const ctx = read(SRC, "http", "context.ts");
    expect(ctx).toContain("checkMfa(def, auth, deps.now()");
    const guard = read(SRC, "auth", "guard.ts");
    expect(guard).toContain("if (!def.recentMfa) return;");
    expect(guard).toContain("MFA_RECENT_REQUIRED");
  });

  it("recentMfa only ever sits on a route that also has mfa", () => {
    for (const r of ROUTES) if (r.recentMfa) expect(r.mfa, r.id).toBe(true);
  });

  it("every other money route that changes data is reviewed", () => {
    const named = new Set([...Object.keys(GUARDED), ...Object.keys(UNGUARDED),
      ...IN_HANDLER.map((x) => x[0])]);
    const loose = ROUTES.filter((r) => r.method !== "GET" &&
      MONEY.test(r.path) && !named.has(r.id)).map((r) => r.id);
    expect(loose).toEqual([]);
  });

  it("a route in the reviewed list really lacks the guard", () => {
    for (const id of Object.keys(UNGUARDED)) {
      const r = ROUTES.find((x) => x.id === id);
      expect(r, id).toBeDefined();
      expect(r!.mfa && r!.recentMfa, id).toBe(false);
    }
  });
});
