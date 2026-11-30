import { DEFAULT_LOC, type Item, type Movement, type Place, type PlaceKind,
  type UnitId } from "./model";

/**
 * The stock room before anyone acts in the demo: five items, each with
 * an opening count. They are history from before the ledger's window, so
 * they post NOTHING (the valuation shows their value, labelled "opening
 * balance, not in the books yet"). None is at its reorder level, so the
 * untouched demo has no low-stock row, note or count. All fictional.
 *
 * The seed is code, not state, so the start state stays plain data.
 */
const MAKER = "emp-027";
const OPENED = "2026-09-30";

const item = (n: number, code: string, name: string, nameAr: string,
  unit: UnitId, reorder: number, note: string): Item => ({
  id: `item-s${n}`, code, name, nameAr, unit, reorder, max: 0, note,
  by: MAKER, on: OPENED });

export const SEED_ITEMS: readonly Item[] = [
  item(1, "PAP-A4", "A4 copy paper, box of five reams",
    "ورق تصوير A4، صندوق خمس رزم", "box", 20, "Main office store."),
  item(2, "TON-K1", "Printer toner, black", "حبر طابعة أسود", "each", 5,
    "Fits the two floor printers."),
  item(3, "CLN-FL", "Floor cleaner", "منظف أرضيات", "litre", 40,
    "Bought in five litre cans."),
  item(4, "CBL-C6", "Network cable, Cat6", "كابل شبكة Cat6", "metre", 200,
    "Cut from the drum."),
  item(5, "VST-HV", "Safety vest, high visibility", "سترة سلامة عاكسة",
    "each", 10, "Issued to site visitors."),
];

const place = (n: number, code: string, name: string, nameAr: string,
  kind: PlaceKind, parent: string | null): Place => ({ id: `loc-s${n}`,
  code, name, nameAr, kind, parent, by: MAKER, on: OPENED });

/** Two warehouses, a location and a bin. The opening counts sit in the
 * first warehouse (DEFAULT_LOC); the rest start empty. */
export const SEED_PLACES: readonly Place[] = [
  place(1, "WH-MAIN", "Main office store", "مخزن المكتب الرئيسي",
    "warehouse", null),
  place(2, "WH-SITE", "Site store", "مخزن الموقع", "warehouse", null),
  place(3, "SHELF-A", "Shelf A", "الرف أ", "location", "loc-s1"),
  place(4, "A-01", "Bin A-01", "الحاوية A-01", "bin", "loc-s3"),
];

const open = (n: number, itemId: string, qty: number,
  unitCost: number): Movement => ({ id: `mov-s${n}`, itemId,
  locId: DEFAULT_LOC, xfer: null, po: null, res: null, kind: "in",
  date: OPENED, qty, dir: 1, value: qty * unitCost, unitCost,
  reason: "opening", ref: "Opening count", note: "", voids: null,
  by: MAKER, on: OPENED });

export const SEED_MOVES: readonly Movement[] = [
  open(1, "item-s1", 60, 8_500),
  open(2, "item-s2", 12, 31_000),
  open(3, "item-s3", 120, 650),
  open(4, "item-s4", 600, 280),
  open(5, "item-s5", 35, 2_400),
];

/** Their value: what valuation holds that the books do not (yet). */
export const OPENING_VALUE: number = SEED_MOVES.reduce((n, m) =>
  n + m.value, 0);
