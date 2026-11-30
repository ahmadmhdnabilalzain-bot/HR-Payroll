import { buildSale, type CartLineIn } from "./build";
import {
  TILL,
  type Counts,
  type Payment,
  type Product,
  type Return,
  type Sale,
  type Shift,
  type TaxCode,
} from "./model";
import { refundShare } from "./vat";

/**
 * The shop before anyone acts in the demo: a price list of 28 fictional
 * products and one closed shift from September with five sales and one
 * return. They are history from before the ledger's window and post
 * NOTHING (postings.ts skips the seeded ids), nothing is waiting for
 * anyone, and the shift is closed, so the untouched demo's Home, bell,
 * counts and trial balance are unchanged. All names are fictional.
 *
 * The seed is code, not state, so the start state stays plain data.
 */
const MAKER = "emp-027";
const DAY = "2026-09-28";

type Row = [string, string, string, string, number, TaxCode, string,
  Product["category"]];

/** sku, barcode, name, Arabic name, price (fils, ex VAT), VAT, stock. */
const ROWS: Row[] = [
  ["PEN-B10", "6290001000011",
    "Ballpoint pens, blue, ten",
    "أقلام حبر أزرق، عشرة",
    1_800, "SR", "", "stationery"],
  ["PEN-K10", "6290001000028",
    "Ballpoint pens, black, ten",
    "أقلام حبر أسود، عشرة",
    1_800, "SR", "", "stationery"],
  ["NBK-A5", "6290001000035",
    "Notebook, A5, ruled",
    "دفتر A5 مسطر",
    950, "SR", "", "stationery"],
  ["NBK-A4", "6290001000042",
    "Notebook, A4, ruled",
    "دفتر A4 مسطر",
    1_400, "SR", "", "stationery"],
  ["PAP-A4", "6290001000059",
    "A4 copy paper, box of five reams",
    "ورق تصوير A4، صندوق خمس رزم",
    11_000, "SR", "PAP-A4", "stationery"],
  ["STP-26", "6290001000066",
    "Stapler with staples",
    "دباسة مع دبابيس",
    2_200, "SR", "", "stationery"],
  ["TAP-CL", "6290001000073",
    "Clear tape, three rolls",
    "شريط لاصق شفاف، ثلاث لفات",
    750, "SR", "", "stationery"],
  ["FLD-10", "6290001000080",
    "Document folders, ten",
    "ملفات مستندات، عشرة",
    2_500, "SR", "", "stationery"],
  ["CLN-FL", "6290001000097",
    "Floor cleaner, per litre",
    "منظف أرضيات، اللتر",
    1_100, "SR", "CLN-FL", "cleaning"],
  ["CLN-GL", "6290001000103",
    "Glass cleaner, spray bottle",
    "منظف زجاج، بخاخ",
    1_350, "SR", "", "cleaning"],
  ["CLN-HS", "6290001000110",
    "Hand soap, 500 ml",
    "صابون يدين، 500 مل",
    900, "SR", "", "cleaning"],
  ["CLN-TW", "6290001000127",
    "Paper towels, six rolls",
    "مناديل ورقية، ست لفات",
    2_800, "SR", "", "cleaning"],
  ["CLN-BG", "6290001000134",
    "Bin bags, large, fifty",
    "أكياس نفايات كبيرة، خمسون",
    1_950, "SR", "", "cleaning"],
  ["TON-K1", "6290001000141",
    "Printer toner, black",
    "حبر طابعة أسود",
    42_000, "SR", "TON-K1", "tech"],
  ["CBL-C6", "6290001000158",
    "Network cable, Cat6, per metre",
    "كابل شبكة Cat6، المتر",
    500, "SR", "CBL-C6", "tech"],
  ["USB-32", "6290001000165",
    "USB memory stick, 32 GB",
    "ذاكرة يو إس بي 32 جيجابايت",
    3_200, "SR", "", "tech"],
  ["MSE-WL", "6290001000172",
    "Wireless mouse",
    "فأرة لاسلكية",
    4_500, "SR", "", "tech"],
  ["KBD-SL", "6290001000189",
    "Slim keyboard",
    "لوحة مفاتيح رفيعة",
    7_900, "SR", "", "tech"],
  ["PWR-4W", "6290001000196",
    "Power strip, four way",
    "مشترك كهربائي رباعي",
    3_900, "SR", "", "tech"],
  ["VST-HV", "6290001000202",
    "Safety vest, high visibility",
    "سترة سلامة عاكسة",
    3_900, "SR", "VST-HV", "safety"],
  ["GLV-WK", "6290001000219",
    "Work gloves, pair",
    "قفازات عمل، زوج",
    1_600, "SR", "", "safety"],
  ["HLM-WH", "6290001000226",
    "Safety helmet, white",
    "خوذة سلامة بيضاء",
    4_800, "SR", "", "safety"],
  ["AID-S1", "6290001000233",
    "First aid kit, small",
    "حقيبة إسعافات أولية صغيرة",
    5_500, "SR", "", "safety"],
  ["WTR-12", "6290001000240",
    "Bottled water, 12 x 500 ml",
    "مياه معبأة، 12 × 500 مل",
    1_200, "ZR", "", "pantry"],
  ["TEA-50", "6290001000257",
    "Tea bags, fifty",
    "أكياس شاي، خمسون",
    1_250, "SR", "", "pantry"],
  ["CFE-GR", "6290001000264",
    "Ground coffee, 250 g",
    "قهوة مطحونة، 250 جم",
    2_450, "SR", "", "pantry"],
  ["DTE-BX", "6290001000271",
    "Dates, gift box",
    "تمر، علبة هدية",
    6_500, "SR", "", "gifts"],
  ["CRD-DM", "6290001000288",
    "Greeting card, blank",
    "بطاقة تهنئة فارغة",
    600, "OOS", "", "gifts"],
];

export const SEED_PRODUCTS: readonly Product[] = ROWS.map((r, i) => ({
  id: `pos-s${i + 1}`, sku: r[0], barcode: r[1], name: r[2], nameAr: r[3],
  unitPrice: r[4], vat: r[5], stockCode: r[6], active: true,
  category: r[7], by: MAKER, on: "2026-09-01" }));

const byId = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
const idOf = (sku: string): string =>
  SEED_PRODUCTS.find((p) => p.sku === sku)!.id;

const cash = (total: number): Payment[] => [{ method: "cash",
  amount: total, tendered: Math.ceil(total / 500) * 500,
  change: Math.ceil(total / 500) * 500 - total, ref: "" }];
const card = (n: number) => (total: number): Payment[] => [{ method: "card",
  amount: total, tendered: 0, change: 0, ref: `DEMO-${String(n)
    .padStart(4, "0")}` }];
const split = (n: number) => (total: number): Payment[] => {
  const c = Math.floor(total / 2 / 100) * 100;
  return [...cash(c), ...card(n)(total - c)];
};

const sale = (n: number, lines: CartLineIn[],
  pay: (t: number) => Payment[], salePct = 0): Sale => buildSale({
  id: `sale-s${n}`, till: TILL, shiftId: "shift-s1", date: DAY,
  cashier: MAKER, seq: n, lines, salePct,
  discReason: salePct > 0 ? "Regular customer" : "", signoffs: [],
  sync: "synced" }, byId, pay);

const l = (sku: string, qty: number, linePct = 0): CartLineIn =>
  ({ productId: idOf(sku), qty, linePct });

export const SEED_SALES: readonly Sale[] = [
  sale(1, [l("PEN-B10", 2), l("NBK-A5", 3)], cash),
  sale(2, [l("TON-K1", 1), l("PAP-A4", 2, 5)], card(1)),
  sale(3, [l("WTR-12", 4), l("TEA-50", 2), l("CFE-GR", 1)], split(2)),
  sale(4, [l("VST-HV", 5), l("GLV-WK", 5)], cash, 3),
  sale(5, [l("CRD-DM", 6), l("DTE-BX", 1)], cash),
];

const sold = SEED_SALES[1]!;
const back = sold.lines[0]!;
const share = refundShare(back, { qty: 0, net: 0, vat: 0 }, 1);

/** One toner taken back and refunded to the card (DEMO-0003). */
export const SEED_RETURNS: readonly Return[] = [{
  id: "ret-s1", number: "RF-T1-0001", saleId: sold.id,
  shiftId: "shift-s1", date: DAY, by: MAKER,
  lines: [{ lineId: back.id, qty: 1, net: share.net, vat: share.vat }],
  net: share.net, vat: share.vat, total: share.net + share.vat,
  refunds: [{ method: "card", amount: share.net + share.vat,
    ref: "DEMO-0003" }],
  reason: "The toner did not fit the printer." }];

const FLOAT = 50_000;
const FLOAT_COUNT: Counts = { "20000": 1, "10000": 2, "5000": 2, "1000": 5 };
const cashIn = SEED_SALES.reduce((a, s) => a + s.payments
  .filter((p) => p.method === "cash").reduce((b, p) => b + p.amount, 0), 0);
const EXPECTED = FLOAT + cashIn;
const SHORT = 500;

/** The one closed shift: counted AED 5.00 short, with a reason. */
export const SEED_SHIFTS: readonly Shift[] = [{
  id: "shift-s1", number: "SH-T1-0001", till: TILL, cashier: MAKER,
  openedOn: DAY, float: FLOAT, floatCount: FLOAT_COUNT, status: "closed",
  closedOn: DAY, closedBy: MAKER, counted: EXPECTED - SHORT,
  countedCount: {}, expected: EXPECTED, variance: -SHORT,
  reason: "Coins given as change were not written down." }];

/** Seeded shifts post nothing (history from before the ledger). */
export const SEEDED_SHIFTS: ReadonlySet<string> = new Set(
  SEED_SHIFTS.map((s) => s.id));
