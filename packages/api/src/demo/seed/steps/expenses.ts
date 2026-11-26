import { demoReceiptPng } from "../../text-pdf";
import { count, tokenOf, type SeedCtx, type SeedStep } from "../context";

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");

async function policy(ctx: SeedCtx): Promise<Record<string, string>> {
  const owner = tokenOf(ctx, "owner");
  const cats: Record<string, string> = {};
  for (const [code, name] of [["meals", "Client meals"],
    ["transport", "Taxi and parking"]]) {
    const r = await ctx.api.call("createExpenseCategory", owner,
      ctx.company, { body: { code, name, kind: "receipt" } });
    cats[code!] = r.id;
  }
  await ctx.api.call("putExpensePolicy", owner, ctx.company, { body: {
    claimWindowDays: 60, limits: [], mileageRates: [], perDiemRates: [],
    expectedVersion: 0 } });
  await ctx.api.call("putApprovalChain", owner, ctx.company, { params:
    { subjectType: "expense-claim" }, body: { tiers: [{ approver:
      { kind: "line-manager" }, minTotal: "0.00" }],
    overLimitApprover: "owner", expectedVersion: 0 } });
  return cats;
}

interface Claim { title: string; cat: string; date: string;
  amount: string; vat: string; supplier: string; receipt: boolean }

async function submit(ctx: SeedCtx, cats: Record<string, string>,
  c: Claim, n: number) {
  const emp = tokenOf(ctx, "employee");
  const receiptIds: string[] = [];
  if (c.receipt) {
    const up = await ctx.api.call("uploadReceipt", emp, ctx.company,
      { body: { fileName: `receipt-${n}.png`, contentType: "image/png",
        dataBase64: b64(demoReceiptPng(n)) } });
    receiptIds.push(up.id);
  }
  const r = await ctx.api.call("createExpenseClaim", emp, ctx.company,
    { body: { title: c.title, items: [{ kind: "receipt",
      categoryId: cats[c.cat], date: c.date, description: c.title,
      receiptIds, amount: c.amount, vatAmount: c.vat,
      supplierName: c.supplier, supplierTrn: "100000000000003" }] } });
  count(ctx, "expenseClaims");
  return ctx.api.call("submitExpenseClaim", emp, ctx.company,
    { params: { id: r.id } });
}

/**
 * The employee's claims: one approved by the line manager (paid with
 * the October run, outside gross and the SIF), one returned, one
 * pending in the manager's inbox.
 */
export const expensesStep: SeedStep = {
  name: "expenses", at: "2026-10-20T06:00:00.000Z",
  async run(ctx) {
    const cats = await policy(ctx);
    const mgr = tokenOf(ctx, "manager");
    const a = await submit(ctx, cats, { title: "Client lunch (demo)",
      cat: "meals", date: "2026-10-15", amount: "425.00", vat: "20.24",
      supplier: "Demo Cafe LLC", receipt: true }, 1);
    await ctx.api.call("approveStep", mgr, ctx.company, { params:
      { id: a.approval.id }, body: { stepOrder: 1 } });
    const b = await submit(ctx, cats, { title: "Parking, client visits",
      cat: "transport", date: "2026-10-16", amount: "60.00", vat: "2.86",
      supplier: "Demo Parking", receipt: false }, 2);
    await ctx.api.call("returnStep", mgr, ctx.company, { params:
      { id: b.approval.id }, body: { stepOrder: 1,
        note: "Please attach the receipt" } });
  },
};

/** Submitted after the run: waits in the manager's inbox. */
export const pendingClaimStep: SeedStep = {
  name: "expense-pending", at: "2026-10-29T06:00:00.000Z",
  async run(ctx) {
    const cats = await ctx.api.call("listExpenseCategories",
      tokenOf(ctx, "owner"), ctx.company);
    const byCode = Object.fromEntries(cats.items.map(
      (c: { code: string; id: string }) => [c.code, c.id]));
    await submit(ctx, byCode, { title: "Taxi and parking, October",
      cat: "transport", date: "2026-10-27", amount: "1180.00",
      vat: "56.19", supplier: "Demo Taxi (fictional)", receipt: true }, 3);
  },
};
