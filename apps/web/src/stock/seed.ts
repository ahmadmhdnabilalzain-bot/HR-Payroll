import {
  type CatId,
  type Item,
  type Movement,
  type Place,
  type PlaceKind,
  type UnitId,
} from "./model";
import { EMPTY, apply, outValue } from "./rules";

/**
 * The stock room before anyone acts in the demo: a trading company's
 * store with 31 items in four categories, three warehouses with bins,
 * and a month of history (opening counts, deliveries, issues, a damaged
 * item, one finished transfer and one still in transit). They are
 * history from before the ledger's window, so they post NOTHING (the
 * valuation shows their value, labelled "opening balance, not in the
 * books yet"). The whole stock, in transit included, is AED 12,120.00,
 * as it has always been. Three items are low: one on hand, one on hand
 * and one because a hold keeps units back (seedState.ts). All
 * fictional.
 *
 * The seed is code, not state, so the start state stays plain data.
 * Every value is worked out once, here, by the same weighted average
 * rules the app uses (rules.ts), so history never drifts.
 */
const MAKER = "emp-027";
const OPENED = "2026-09-30";

type ItemRow = [code: string, name: string, nameAr: string, unit: UnitId,
  cat: CatId, reorder: number, max: number, cost: number];

const ITEM_ROWS: readonly ItemRow[] = [
  ["PAP-A4", "A4 copy paper, box of five reams",
    "ورق تصوير A4، صندوق خمس رزم",
    "box", "office", 20, 60, 8500],
  ["TON-K1", "Printer toner, black",
    "حبر طابعة أسود",
    "each", "it", 5, 15, 31000],
  ["CLN-FL", "Floor cleaner",
    "منظف أرضيات",
    "litre", "cleaning", 40, 120, 650],
  ["CBL-C6", "Network cable, Cat6",
    "كابل شبكة Cat6",
    "metre", "it", 200, 800, 300],
  ["VST-HV", "Safety vest, high visibility",
    "سترة سلامة عاكسة",
    "each", "safety", 10, 40, 2400],
  ["PEN-BL", "Ballpoint pens, blue, box of 50",
    "أقلام حبر أزرق، صندوق 50",
    "box", "office", 10, 30, 1200],
  ["STP-26", "Staples 26/6, box",
    "دبابيس 26/6، علبة",
    "box", "office", 10, 40, 450],
  ["NTB-A5", "Notebooks A5, pack of ten",
    "دفاتر A5، عبوة عشرة",
    "pack", "office", 15, 50, 1800],
  ["FLD-LT", "Lever-arch folders, pack of five",
    "ملفات أرشيف، عبوة خمسة",
    "pack", "office", 10, 40, 2200],
  ["ENV-DL", "Envelopes DL, box of 100",
    "مظاريف DL، صندوق 100",
    "box", "office", 8, 30, 1500],
  ["TAP-CL", "Clear tape rolls",
    "شريط لاصق شفاف",
    "each", "office", 12, 40, 350],
  ["MRK-WB", "Whiteboard markers, set of four",
    "أقلام سبورة، طقم أربعة",
    "set", "office", 8, 24, 1600],
  ["RBB-BX", "Rubber bands, box",
    "أربطة مطاطية، علبة",
    "box", "office", 10, 60, 250],
  ["USB-32", "USB stick 32 GB",
    "ذاكرة USB سعة 32 جيجابايت",
    "each", "it", 10, 30, 2800],
  ["MSE-WL", "Wireless mouse",
    "فأرة لاسلكية",
    "each", "it", 6, 20, 4500],
  ["KBD-US", "Keyboard, US layout",
    "لوحة مفاتيح",
    "each", "it", 5, 15, 6500],
  ["HDM-2M", "HDMI cable, 2 metre",
    "كابل HDMI طول مترين",
    "each", "it", 8, 25, 2200],
  ["PWR-4W", "Power strip, four way",
    "موزع كهرباء رباعي",
    "each", "it", 8, 24, 3800],
  ["LBL-TH", "Thermal label roll",
    "رول ملصقات حرارية",
    "each", "it", 6, 20, 2600],
  ["HND-SP", "Hand soap",
    "صابون اليدين",
    "litre", "cleaning", 20, 60, 900],
  ["TIS-BX", "Facial tissue, carton of 48",
    "مناديل ورقية، كرتون 48",
    "carton", "cleaning", 10, 30, 4800],
  ["BIN-LN", "Bin liners, pack of 100",
    "أكياس نفايات، عبوة 100",
    "pack", "cleaning", 15, 50, 1100],
  ["MOP-HD", "Mop heads",
    "رؤوس مماسح",
    "each", "cleaning", 6, 20, 1400],
  ["DSF-5L", "Disinfectant",
    "مطهّر",
    "litre", "cleaning", 20, 60, 1200],
  ["SPG-PK", "Sponges, pack of ten",
    "إسفنج تنظيف، عبوة عشرة",
    "pack", "cleaning", 10, 30, 600],
  ["GLV-NT", "Work gloves, pair",
    "قفازات عمل، زوج",
    "pack", "safety", 12, 40, 3200],
  ["HLM-WH", "Hard hat, white",
    "خوذة سلامة بيضاء",
    "each", "safety", 8, 25, 3600],
  ["GGL-CL", "Safety goggles, clear",
    "نظارات سلامة شفافة",
    "each", "safety", 8, 25, 1500],
  ["EAR-PL", "Ear plugs, box of 100",
    "سدادات أذن، صندوق 100",
    "box", "safety", 6, 20, 2000],
  ["FAK-01", "First-aid kit",
    "حقيبة إسعافات أولية",
    "each", "safety", 4, 12, 8500],
  ["SGN-WT", "Wet floor sign",
    "لافتة أرضية مبللة",
    "each", "safety", 3, 10, 4200],
];

const NOTES: Record<string, string> = { "PAP-A4": "Depot and shelf bin.",
  "TON-K1": "Fits the two floor printers.", "CLN-FL": "Bought in five " +
  "litre cans.", "CBL-C6": "Cut from the drum.", "VST-HV": "Issued to " +
  "site visitors." };

export const SEED_ITEMS: readonly Item[] = ITEM_ROWS.map(
  ([code, name, nameAr, unit, cat, reorder, max], i): Item => ({
    id: `item-s${i + 1}`, code, name, nameAr, unit, cat, reorder, max,
    note: NOTES[code] ?? "", by: MAKER, on: OPENED }));

/** The unit cost of an item's stock (what every purchase paid, bar one). */
const COST: Record<string, number> = Object.fromEntries(
  ITEM_ROWS.map((r) => [`item-s${ITEM_ROWS.indexOf(r) + 1}`, r[7]]));

const place = (n: number, code: string, name: string, nameAr: string,
  kind: PlaceKind, parent: string | null): Place => ({ id: `loc-s${n}`,
  code, name, nameAr, kind, parent, by: MAKER, on: OPENED });

/** Three warehouses, two locations' worth of shelving and three bins.
 * The first warehouse is DEFAULT_LOC (model.ts). */
export const SEED_PLACES: readonly Place[] = [
  place(1, "WH-MAIN", "Main office store", "مخزن المكتب الرئيسي",
    "warehouse", null),
  place(2, "WH-SITE", "Site store", "مخزن الموقع", "warehouse", null),
  place(3, "SHELF-A", "Shelf A", "الرف أ", "location", "loc-s1"),
  place(4, "A-01", "Bin A-01", "الحاوية A-01", "bin", "loc-s3"),
  place(5, "WH-DEPOT", "Depot", "المستودع", "warehouse", null),
  place(6, "D-01", "Bin D-01", "الحاوية D-01", "bin", "loc-s5"),
  place(7, "SITE-B1", "Bin B-1", "الحاوية B-1", "bin", "loc-s2"),
];

type Kind = "in" | "out" | "dmg" | "xout" | "xin" | "up" | "down" | "back";
/** item number, place, kind, units, unit cost (in only), day, reason,
 * reference, note, transfer. */
type Row = [no: number, loc: string, kind: Kind, qty: number, cost: number,
  day: string, reason: string, ref: string, note: string, xfer: string];

const OPEN = (no: number, loc: string, qty: number): Row => [no, loc, "in",
  qty, COST[`item-s${no}`]!, OPENED, "opening", "Opening count", "", ""];
const IN = (no: number, loc: string, qty: number, cost: number,
  day: string, ref: string): Row => [no, loc, "in", qty, cost, day,
  "supplier", ref, "", ""];
const OUT = (no: number, loc: string, qty: number, day: string,
  reason: string, ref: string): Row => [no, loc, "out", qty, 0, day,
  reason, ref, "", ""];

const ROWS: readonly Row[] = [
  OPEN(1, "loc-s5", 8), OPEN(1, "loc-s4", 8), OPEN(2, "loc-s1", 7),
  OPEN(3, "loc-s2", 40), OPEN(4, "loc-s1", 460), OPEN(5, "loc-s7", 24),
  OPEN(6, "loc-s1", 10), OPEN(6, "loc-s4", 4), OPEN(7, "loc-s4", 33),
  OPEN(8, "loc-s3", 25), OPEN(9, "loc-s3", 18), OPEN(10, "loc-s3", 12),
  OPEN(11, "loc-s1", 24), OPEN(12, "loc-s1", 14), OPEN(13, "loc-s1", 45),
  OPEN(14, "loc-s1", 20), OPEN(15, "loc-s1", 8), OPEN(16, "loc-s1", 6),
  OPEN(17, "loc-s1", 13), OPEN(18, "loc-s1", 12), OPEN(19, "loc-s1", 8),
  OPEN(20, "loc-s2", 24), OPEN(21, "loc-s5", 15), OPEN(22, "loc-s2", 10),
  OPEN(23, "loc-s2", 7), OPEN(24, "loc-s2", 24), OPEN(25, "loc-s2", 12),
  OPEN(26, "loc-s7", 24), OPEN(27, "loc-s7", 10), OPEN(28, "loc-s7", 10),
  OPEN(29, "loc-s7", 8), OPEN(30, "loc-s2", 5), OPEN(31, "loc-s2", 4),
  IN(3, "loc-s2", 20, 650, "2026-10-05", "Gulf Janitorial"),
  OUT(7, "loc-s4", 6, "2026-10-09", "used", "Print room"),
  IN(1, "loc-s5", 12, 9_500, "2026-10-08", "Al Noor Stationers"),
  OUT(8, "loc-s3", 5, "2026-10-10", "used", "Training room"),
  OUT(26, "loc-s7", 4, "2026-10-11", "used", "Site gloves"),
  [6, "loc-s1", "xout", 10, 0, "2026-10-12", "", "XFER-1", "", "xfer-1"],
  IN(22, "loc-s2", 10, 1_100, "2026-10-12", "Gulf Janitorial"),
  [6, "loc-s4", "xin", 10, 0, "2026-10-13", "", "XFER-1", "", "xfer-1"],
  [28, "loc-s7", "dmg", 1, 0, "2026-10-13", "damaged", "",
    "Cracked in storage", ""],
  OUT(1, "loc-s4", 2, "2026-10-14", "used", "Print room"),
  OUT(1, "loc-s5", 4, "2026-10-15", "used", "Print room"),
  OUT(3, "loc-s2", 8, "2026-10-16", "used", "Site cleaning"),
  OUT(20, "loc-s2", 10, "2026-10-17", "used", "Washrooms"),
  OUT(14, "loc-s1", 5, "2026-10-18", "sample", "Client event"),
  OUT(4, "loc-s1", 90, "2026-10-19", "used", "Site cabling"),
  OUT(2, "loc-s1", 3, "2026-10-20", "used", "Floor printers"),
  OUT(21, "loc-s5", 3, "2026-10-21", "used", "Washrooms"),
  OUT(5, "loc-s7", 6, "2026-10-22", "used", "Visitor issue"),
  [26, "loc-s7", "xout", 6, 0, "2026-10-24", "", "XFER-2", "", "xfer-2"],
  // The closed count-2 (seedState.ts): eight rolls of tape short, one
  // USB stick over, the same value each way, so the stock is unchanged.
  [11, "loc-s1", "down", 8, 0, "2026-10-25", "count-down", "count-2",
    "Count count-2: TAP-CL", ""],
  [14, "loc-s1", "up", 1, 0, "2026-10-25", "count-up", "count-2",
    "Count count-2: USB-32", ""],
  // A delivery keyed in twice and taken back at once (a void keeps the
  // first line; the transfer column holds the id it takes back).
  IN(13, "loc-s1", 20, 250, "2026-10-26", "Al Noor Stationers"),
  [13, "loc-s1", "back", 20, 0, "2026-10-26", "", "", "Entered twice",
    "mov-s55"],
];

/** Positions as the rows are laid down, so every value is exact. */
function build(): { moves: Movement[]; transit: number } {
  const pos = new Map<string, { qty: number; value: number }>();
  const held = new Map<string, number>();
  const moves: Movement[] = [];
  ROWS.forEach(([no, loc, kind, qty, cost, day, reason, ref, note, xfer],
    i) => {
    const itemId = `item-s${no}`;
    const key = `${itemId}|${loc}`;
    const p = pos.get(key) ?? EMPTY;
    const was = kind === "back" ? moves.find((x) => x.id === xfer)
      : undefined;
    const into = kind === "in" || kind === "xin" || kind === "up";
    const value = kind === "in" ? qty * cost
      : kind === "up" ? qty * COST[itemId]!
      : kind === "xin" ? held.get(xfer)!
      : was !== undefined ? was.value : outValue(p, qty)!;
    if (kind === "xout") held.set(xfer, value);
    const m: Movement = { id: `mov-s${i + 1}`, itemId, locId: loc,
      xfer: kind === "xout" || kind === "xin" ? xfer : null, po: null,
      res: null,
      kind: kind === "dmg" || kind === "up" || kind === "down"
        ? "adjust" : kind === "back" ? "void" : kind, date: day, qty,
      dir: into ? 1 : -1, value, unitCost: kind === "in" ? cost : null,
      reason, ref, note,
      voids: was === undefined ? null : was.id, by: MAKER, on: day };
    moves.push(m);
    pos.set(key, apply(p, m));
  });
  return { moves, transit: held.get("xfer-2")! };
}

const BUILT = build();
export const SEED_MOVES: readonly Movement[] = BUILT.moves;

/** The units held and what is in transit at the start (seedState.ts). */
export const SEED_TRANSIT: number = BUILT.transit;

/** Their value: what valuation holds that the books do not (yet): the
 * stock at the places and the stock still in transit. */
export const OPENING_VALUE: number = SEED_MOVES.reduce((n, m) =>
  n + m.dir * m.value, 0) + SEED_TRANSIT;
