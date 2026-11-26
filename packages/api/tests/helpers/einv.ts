import type { FakeEInvoiceProvider } from
  "../../src/einvoicing/fake-provider";
import { seedCompany, type Seeded } from "./seed";
import { asUser, seedVat, type VatSeed } from "./seed-vat";
import { makeApp, type Res } from "./test-app";

export const ADDRESS = { line1: "Office 1", city: "Dubai", emirate: "DU",
  country: "AE" };
export const BUYER = { name: "Buyer Trading LLC", trn: "200000000000005",
  tradeLicenceNumber: null, address: ADDRESS };
export const LINE = { description: "Consulting", quantity: "2",
  unitPrice: "500.00", net: "1000.00", treatment: "standard",
  vat: "50.00" };

export function draft(categoryId: string,
  over: Record<string, unknown> = {}) {
  return { type: "invoice", number: "INV-1", issueDate: "2026-11-20",
    transactionDate: "2026-11-20", buyer: BUYER, supplierAddress: ADDRESS,
    lines: [LINE], categoryId, emirate: "DU", ...over };
}

/** A canonical received invoice addressed to `buyerTrn`. */
export function canonical(buyerTrn: string,
  over: Record<string, unknown> = {}) {
  return { type: "invoice", number: "SUP-1", issueDate: "2026-11-10",
    transactionDate: "2026-11-10", currency: "AED",
    supplier: { name: "Supplier LLC", trn: "100000000000029",
      tradeLicenceNumber: null, address: ADDRESS },
    buyer: { ...BUYER, name: "Sample Trading LLC", trn: buyerTrn },
    lines: [{ ...LINE, quantity: "1", unitPrice: "100.00", net: "100.00",
      vat: "5.00" }],
    totals: { net: "100.00", vat: "5.00", gross: "105.00" },
    precedingInvoiceNumber: null, creditReason: null, ...over };
}

export interface EinvWorld {
  ctx: Awaited<ReturnType<typeof makeApp>>;
  s: Seeded;
  v: VatSeed;
  fake: FakeEInvoiceProvider;
  hr: ReturnType<typeof asUser>;
  create: (over?: Record<string, unknown>) => Promise<Res>;
  send: (id: string, key: string) => Promise<Res>;
  sync: () => Promise<Res>;
}

export async function einvWorld(name: string,
  opts: { start?: string; profile?: Record<string, unknown> } = {})
  : Promise<EinvWorld> {
  const ctx = await makeApp({ start: opts.start ??
    "2026-11-26T08:00:00.000Z" });
  const s = await seedCompany(ctx, name);
  const v = await seedVat(ctx, s, opts.profile ?? {});
  const hr = asUser(ctx, s, s.hr);
  return { ctx, s, v, hr,
    fake: ctx.deps.einvoiceProvider as FakeEInvoiceProvider,
    create: (over = {}) => hr("POST", "/v1/einvoices",
      draft(v.categories.stdSales, over)),
    send: (id, key) => hr("POST", `/v1/einvoices/${id}/send`, undefined,
      { "idempotency-key": key }),
    sync: () => hr("POST", "/v1/einvoices/sync") };
}
