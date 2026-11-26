import { seedCompany, type Seeded } from "./seed";
import { asUser, seedVat, type VatSeed } from "./seed-vat";
import { makeApp, type Res } from "./test-app";
import { purchase, sale } from "./vat-docs";

export const NOV = "2026-11-26T08:00:00.000Z";
export const Q3 = "2026-07-01";
const NONE = { kind: "none" };
export const ALL_NONE = { box2: NONE, box6: NONE, box7: NONE,
  adjustments: {}, refundRequested: false };

export interface ReturnsWorld {
  ctx: Awaited<ReturnType<typeof makeApp>>;
  s: Seeded;
  v: VatSeed;
  saleId: string;
  purchaseId: string;
  hr: ReturnType<typeof asUser>;
  owner: ReturnType<typeof asUser>;
  compute: (periodStart?: string) => Promise<Res>;
  putInputs: (id: string, inputs?: unknown) => Promise<Res>;
  markFiled: (id: string, ref?: string) => Promise<Res>;
  /** Compute Q3, then enter Boxes 2, 6 and 7 as none. */
  completeQ3: () => Promise<Res>;
}

async function ok(p: Promise<Res>, want = 201): Promise<Res> {
  const r = await p;
  if (r.status !== want) throw new Error(`${r.status} ${r.text}`);
  return r;
}

/**
 * Clock 2026-11-26; a DU standard sale net 1000.00 VAT 50.00 dated
 * 2026-08-10 and a standard purchase net 100.00 VAT 5.00 dated
 * 2026-08-12 with claimed VAT 5.00.
 */
export async function returnsWorld(name: string,
  over: Record<string, unknown> = {}): Promise<ReturnsWorld> {
  const ctx = await makeApp({ start: NOV });
  const s = await seedCompany(ctx, name);
  const v = await seedVat(ctx, s, over);
  const hr = asUser(ctx, s, s.hr);
  const owner = asUser(ctx, s, s.owner);
  const a = await ok(hr("POST", "/v1/vat/documents",
    sale(v.categories.stdSales)));
  const b = await ok(hr("POST", "/v1/vat/documents",
    purchase(v.categories.stdPurchases, { claimedVat: "5.00" })));
  const compute = (periodStart = Q3) => hr("POST", "/v1/vat/returns",
    { periodStart });
  const putInputs = (id: string, inputs: unknown = ALL_NONE) =>
    hr("PUT", `/v1/vat/returns/${id}/inputs`, inputs);
  const markFiled = (id: string, ref = "FTA-REF-1") => owner("POST",
    `/v1/vat/returns/${id}/mark-filed`, { filedOn: "2026-10-20",
      ftaReference: ref, checklistConfirmed: true });
  const completeQ3 = async () => {
    const c = await ok(compute(), 200);
    return ok(putInputs(c.body.id), 200);
  };
  return { ctx, s, v, saleId: a.body.id, purchaseId: b.body.id, hr, owner,
    compute, putInputs, markFiled, completeQ3 };
}
