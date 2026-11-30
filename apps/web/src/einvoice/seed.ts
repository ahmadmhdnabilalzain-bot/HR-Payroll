import type { Doc, DocLine, Party, TaxCode } from "./model";

/**
 * The sample sales invoices of the demo company: fictional customers,
 * fictional numbers, and a few honest faults left in on purpose so the
 * checks have something to find (a missing number, a tax that does not
 * match its net, a customer number of the wrong length, a date still
 * to come, a number used twice). The seed is code, not state.
 */
export const SELLER: Party = { name: "Demo Company LLC",
  trn: "100900123400003" };

const WASL: Party = { name: "Al Wasl Facilities Management LLC",
  trn: "100311122200003" };
const RIMAL: Party = { name: "Rimal Catering Services LLC",
  trn: "100322233300003" };
const NOOR: Party = { name: "Noor Medical Supplies LLC",
  trn: "100333344400003" };

const line = (description: string, net: number, vat: number | null,
  taxCode: TaxCode = "SR"): DocLine => ({ description, net, vat, taxCode });

const inv = (n: string, issue: string, due: string, buyer: Party,
  lines: DocLine[], statedTotal: number | null = null): Doc => ({
  id: `si-${n}`, kind: "sales", number: n, issueDate: issue,
  dueDate: due, seller: SELLER, buyer, currency: "AED", lines,
  statedTotal, href: `#/einvoice/invoice/si-${n}` });

export const SEED_SALES: readonly Doc[] = [
  inv("SI-2026-0001", "2026-08-03", "2026-09-02", WASL,
    [line("Monthly facilities service, July", 1_200_000, 60_000)]),
  inv("SI-2026-0002", "2026-08-17", "2026-09-16", RIMAL,
    [line("Catering service, staff event", 480_000, 24_000)],
    504_000),
  inv("SI-2026-0003", "2026-09-01", "2026-10-01", NOOR,
    [line("Medical supplies, first order", 765_050, 38_253),
      line("Delivery", 25_000, 1_250)]),
  inv("SI-2026-0004", "2026-09-14", "2026-10-14", WASL,
    [line("Monthly facilities service, August", 1_200_000, 60_000)]),
  inv("SI-2026-0005", "2026-09-28", "2026-10-28", RIMAL,
    [line("Catering service, quarterly", 910_000, 45_500)]),
  // 0006 was never issued or never kept: a gap.
  inv("SI-2026-0007", "2026-10-05", "2026-11-04", NOOR,
    [line("Medical supplies, export order", 500_000, 0, "ZR")]),
  inv("SI-2026-0008", "2026-10-09", "2026-11-08", WASL,
    [line("Monthly facilities service, September", 1_000_000, 40_000)]),
  inv("SI-2026-0009", "2026-10-12", "2026-11-11",
    { name: RIMAL.name, trn: "10032223330003" },
    [line("Catering service, October", 320_000, 16_000)]),
  inv("SI-2026-0010", "2026-10-15", "2026-11-14",
    { name: NOOR.name, trn: "" },
    [line("Medical supplies, repeat order", 210_000, 10_500)]),
  inv("SI-2026-0011", "2026-11-15", "2026-12-15", WASL,
    [line("Monthly facilities service, October", 1_200_000, 60_000)]),
  { ...inv("SI-2026-0005", "2026-09-29", "2026-10-29", NOOR,
    [line("Medical supplies, third order", 150_000, 7_500)]),
  id: "si-SI-2026-0005-b", href: "#/einvoice/invoice/si-SI-2026-0005-b" },
];
