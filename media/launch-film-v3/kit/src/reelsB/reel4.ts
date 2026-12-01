import type { Beat } from "./Reel";
/* Reel 4. MubinFlow - Finance and Bookkeeping. Twelve features, each a real screen of the demo (fictional data), cropped
 * below the top bar to the figure or control the line is about. Regions are page px of the 1440-wide capture. */
export const REEL4: Beat[] = [
  { line: "h1", tr: "fade", kind: "foot", file: "F14b_take1", from: 12, fx: 0.5, hot: "agree" },
  { line: "h2", tr: "cover", kind: "ask", hot: "checked", kicker: "Every month" },
  { line: "h3", tr: "pushLeft", kind: "foot", file: "F02c_take1", from: 40, fx: 0.6, hot: "books" },
  { line: "f1", tr: "zoom", kind: "plane", src: "rb4-journal", region: [250, 195, 400, 310], kicker: "Payroll journal", head: ["Signed off.", "Posted."] },
  { line: "f2", tr: "wipeDown", kind: "figure", whole: "938,680", cents: "94", kicker: "TRIAL BALANCE", sub: "Both sides agree." },
  { line: "f3", tr: "pushUp", kind: "plane", src: "rb4-periods", region: [250, 335, 480, 430], kicker: "Periods", head: ["Month locks."], bg: "F02a_take1", bgFrom: 20, side: -1 },
  { line: "f4", tr: "fade", kind: "plane", src: "rb4-payables", region: [250, 318, 470, 172], kicker: "Supplier bills", head: ["Two people,", "every bill."], top: true },
  { line: "f5", tr: "swing", kind: "plane", src: "rb4-aging", region: [250, 195, 430, 400], kicker: "Aged receivables", head: ["Owed by", "customers."], bg: "F10a_take1", bgFrom: 30, bgFx: 0.7 },
  { line: "f6", tr: "uncover", kind: "plane", src: "rb4-budget", region: [250, 380, 560, 480], kicker: "Budget against actual", head: ["Plan beside", "the ledger."], side: -1 },
  { line: "f7", tr: "wipeRight", kind: "plane", src: "rb4-assets", region: [250, 195, 440, 385], kicker: "Fixed assets", head: ["One register."], bg: "F05b_take2", bgFrom: 20, bgFx: 0.33 },
  { line: "f8", tr: "pushRight", kind: "plane", src: "rb4-cash", region: [250, 800, 520, 240], kicker: "Cash-flow forecast", head: ["Cover,", "before the run."], top: true, side: -1 },
  { line: "f9", tr: "cover", kind: "plane", src: "rb4-ct", region: [250, 645, 630, 330], kicker: "Corporate tax", head: ["Line by line."], bg: "F09_take2", bgFrom: 20, bgFx: 0.3 },
  { line: "f10", tr: "zoom", kind: "plane", src: "rb4-vat", region: [250, 855, 660, 240], kicker: "VAT return", head: ["Your decision,", "kept visible."], side: -1 },
  { line: "f11", tr: "pushDown", kind: "plane", src: "rb4-suppliers", region: [250, 345, 560, 480], kicker: "Suppliers", head: ["A second person,", "first."], bg: "F02b_take1", bgFrom: 20 },
  { line: "f12", tr: "swing", kind: "plane", src: "rb4-parallel", region: [250, 505, 640, 400], kicker: "Parallel run", head: ["Matches.", "Differs."], top: true },
  { line: "c1", tr: "fade", kind: "foot", file: "F09_take1", from: 20, fx: 0.5, hot: "answer" },
  { line: "g1", tr: "dip", kind: "group" },
];
