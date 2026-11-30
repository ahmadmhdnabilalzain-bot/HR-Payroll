import type { Cam, CardShot, CursorKey, Hl, HeroShot, MarkShot, Shot, TrKind, UiShot } from "./engine";

/**
 * The shot list: one idea per shot, cut on the first word of the phrase it illustrates (at = [vo line, word index]).
 * Every product shot is a crop of a real capture (1440x900 px space) that frames the single figure or control the
 * spoken line is about. Cam = [centre x, centre y, visible width]; the window is 2:1, so visible height = width / 2.
 */
const cam = (c: readonly [number, number, number]): Cam => ({ cx: c[0], cy: c[1], w: c[2] });
const cur = (...k: [number, number, number][]): CursorKey[] => k.map(([t, x, y]) => ({ t, x, y }));

type At = readonly [string, number, number?] | number;
type UiOpts = { b?: readonly [number, number, number]; cur?: CursorKey[]; click?: number[]; hl?: Hl; swap?: { src: string; t: number }; tone?: "stage" | "paper"; kick?: string; idx?: number; tr?: TrKind; dim?: UiShot["dim"]; win?: readonly [number, number]; note?: string };
const ui = (at: At, src: string, a: readonly [number, number, number], o: UiOpts = {}): UiShot => ({ k: "ui", at, src, a: cam(a), b: o.b ? cam(o.b) : undefined, cur: o.cur, click: o.click, hl: o.hl, swap: o.swap, tone: o.tone, kick: o.kick, idx: o.idx, tr: o.tr, dim: o.dim, win: o.win, note: o.note });
const card = (at: At, text: string, o: Partial<CardShot> = {}): CardShot => ({ k: "card", at, text, ...o });

const PEOPLE = { idx: 0, kick: "People" };
const DOCS = { idx: 1, kick: "Documents and letters", tone: "paper" as const };
const LEAVE = { idx: 2, kick: "Leave" };
const ATT = { idx: 3, kick: "Attendance and shifts" };
const EXP = { idx: 4, kick: "Expenses", tone: "paper" as const };
const HIRE = { idx: 5, kick: "Hiring" };
const OPS = { idx: 6, kick: "Operations and tasks" };
const PAY = { idx: 7, kick: "Payroll" };
const EXPL = { idx: 8, kick: "Every figure explains itself" };
const WPS = { idx: 9, kick: "Salary file", tone: "paper" as const };
const SIGN = { idx: 10, kick: "Sign-off and audit trail" };
const LEDG = { idx: 11, kick: "Ledger" };
const REP = { idx: 12, kick: "Reports", tone: "paper" as const };
const PRIV = { idx: 13, kick: "Privacy" };
const UAE = { idx: 14, kick: "The UAE workforce" };
const ARAB = { idx: 15, kick: "Arabic and English" };

export const SHOTS: Shot[] = [
  /* ---- cold open: ten silent seconds, the old way, one word per beat */
  card(0, "Spreadsheets.", { mode: "mask", rule: true }),
  card(1.15, "Email chains.", { mode: "scale" }),
  card(2.2, "Sticky notes.", { mode: "rise", tone: "accent" }),
  card(3.15, "Paper files.", { mode: "fade", size: 14, tone: "paper" }),
  card(4.0, "Which version?", { mode: "scale" }),
  card(4.9, "Chasing signatures.", { mode: "mask" }),
  card(5.95, "Copy. Paste. *Repeat.*", { mode: "rise" }),
  card(7.1, "Every month.", { mode: "scale", size: 14 }),
  card(8.1, "The 28th.", { mode: "mask", size: 18, rule: true }),
  card(9.6, "And no one can say why.", { mode: "fade", size: 8 }),
  card(["v01", 0, -0.1], "Every month, a company\npays its *people*.", { size: 8 }),
  card(["v02", 0, -0.1], "The same *question*,\nevery month.", { size: 8, mode: "fade" }),
  card(["v02", 6, -0.15], "Why is it *this* number?", { size: 9, mode: "scale" }),
  card(["v02b", 0, -0.1], "Hours.", { size: 17, mode: "mask" }),
  card(["v02b", 4, -0.1], "Leave.", { size: 17, mode: "mask" }),
  card(["v02b", 7, -0.1], "*Salaries.*", { size: 17, mode: "mask" }),

  /* ---- reveal */
  { k: "mark", at: ["v03", 0, -0.2], big: true } as MarkShot,
  { k: "hero", at: ["v04", 0, -0.1], src: "home", text: "HR, payroll and finance.", kind: "browser", tr: "blur" } as HeroShot,
  { k: "hero", at: ["v04", 4, -0.1], src: "home", text: "For companies in the UAE.", kind: "both", src2: "phone-home", tr: "push" } as HeroShot,
  card(["v04", 9, -0.1], "One *system*.", { size: 14, mode: "scale" }),

  /* ---- people */
  ui(["v05", 0, -0.12], "people", [520, 440, 800], { ...PEOPLE, tr: "whip", b: [520, 450, 740], cur: cur([0.2, 330, 300], [0.9, 330, 392]) }),
  ui(["v05", 4, -0.12], "people", [1045, 370, 780], { ...PEOPLE, tr: "blur", b: [1045, 360, 740], cur: cur([0, 430, 400], [1.0, 1320, 246]), click: [1.1] }),
  ui(["v05", 9, -0.12], "people", [1045, 440, 740], { ...PEOPLE, tr: "blur", hl: { x: 690, y: 345, w: 710, h: 50, t: 0.3 } }),
  ui(["v05b", 0, -0.12], "people", [1045, 520, 740], { ...PEOPLE, tr: "blur", cur: cur([0, 760, 600], [0.5, 846, 526]), click: [0.55], hl: { x: 690, y: 500, w: 290, h: 48, t: 0.6 } }),
  ui(["v05b", 2, -0.12], "person", [1050, 640, 620], { ...PEOPLE, tr: "blur", hl: { x: 1030, y: 585, w: 370, h: 150, t: 0.2 } }),

  /* ---- documents */
  ui(["v06", 0, -0.12], "letters", [830, 500, 1180], { ...DOCS, tr: "whip", b: [830, 500, 1180] }),
  ui(["v06", 3, -0.12], "letters", [830, 490, 1230], { ...DOCS, tr: "blur", hl: { x: 262, y: 416, w: 1136, h: 62, t: 0.2 }, cur: cur([0, 1000, 600], [0.9, 420, 446]) }),
  ui(["v06", 6, -0.12], "verify", [610, 380, 800], { ...DOCS, tr: "blur", hl: { x: 280, y: 330, w: 500, h: 76, t: 0.2 } }),
  ui(["v06", 10, -0.12], "verify", [580, 400, 720], { ...DOCS, tr: "blur", cur: cur([0, 420, 380], [0.8, 828, 380]), click: [0.9] }),

  /* ---- leave */
  ui(["v07", 0, -0.12], "leave-form", [1180, 540, 560], { ...LEAVE, tr: "whip", b: [1180, 560, 540], cur: cur([0, 1000, 330], [0.9, 1090, 396]), click: [1.0] }),
  ui(["v07", 3, -0.12], "me-leave", [830, 620, 1230], { ...LEAVE, tr: "blur", hl: { x: 262, y: 650, w: 1134, h: 72, t: 0.3 } }),
  ui(["v07", 6, -0.12], "me-leave", [500, 450, 560], { ...LEAVE, tr: "blur", b: [480, 450, 520], hl: { x: 268, y: 392, w: 420, h: 100, t: 0.3 } }),

  /* ---- attendance */
  ui(["v08", 0, -0.12], "attendance", [712, 350, 900], { ...ATT, tr: "mask", b: [712, 360, 860] }),
  ui(["v08", 3, -0.12], "attendance", [990, 560, 840], { ...ATT, tr: "blur", cur: cur([0, 700, 520], [1.0, 1300, 470]) }),
  ui(["v08", 7, -0.12], "shifts", [712, 540, 900], { ...ATT, tr: "blur", b: [712, 560, 860] }),
  ui(["v08", 10, -0.12], "attendance", [712, 360, 900], { ...ATT, tr: "blur", cur: cur([0, 1100, 500], [0.8, 790, 312]), click: [0.9], swap: { src: "attendance-flags", t: 0.95 } }),
  ui(["v08", 14, -0.12], "attendance-flags", [712, 470, 900], { ...ATT, tr: "blur", hl: { x: 262, y: 395, w: 1134, h: 170, t: 0.2 } }),

  /* ---- expenses */
  ui(["v14", 0, -0.12], "expenses-hr", [560, 520, 800], { ...EXP, tr: "push", b: [580, 520, 760] }),
  ui(["v14", 3, -0.12], "expenses-hr", [900, 540, 760], { ...EXP, tr: "blur", hl: { x: 154, y: 478, w: 1134, h: 120, t: 0.3 } }),
  ui(["v14", 7, -0.12], "expenses-hr", [960, 540, 720], { ...EXP, tr: "blur", cur: cur([0, 700, 560], [0.8, 1040, 520]) }),
  ui(["v14", 14, -0.12], "bills", [830, 700, 1230], { ...EXP, tr: "blur", b: [830, 720, 1180] }),

  /* ---- hiring */
  ui(["v15", 0, -0.12], "hiring", [700, 430, 900], { ...HIRE, tr: "whip", b: [700, 440, 860] }),
  ui(["v15", 5, -0.12], "hiring", [900, 470, 820], { ...HIRE, tr: "blur", hl: { x: 930, y: 424, w: 160, h: 112, t: 0.3 } }),
  ui(["v15", 9, -0.12], "hiring", [640, 360, 760], { ...HIRE, tr: "blur", cur: cur([0, 500, 340], [0.7, 330, 336]), click: [0.8] }),

  /* ---- operations */
  ui(["v16", 0, -0.12], "tasks", [712, 500, 900], { ...OPS, tr: "mask", b: [712, 520, 860] }),
  ui(["v16", 5, -0.12], "attendance", [712, 350, 900], { ...OPS, tr: "blur", hl: { x: 262, y: 236, w: 640, h: 56, t: 0.2 } }),
  ui(["v16", 9, -0.12], "tasks", [712, 520, 900], { ...OPS, tr: "blur", hl: { x: 262, y: 384, w: 1134, h: 70, t: 0.2 } }),

  /* ---- payroll */
  ui(["v09", 0, -0.12], "home", [720, 450, 1440], { ...PAY, tr: "whip", b: [700, 440, 1300] }),
  ui(["v09", 6, -0.12], "home", [540, 430, 640], { ...PAY, tr: "morph", b: [540, 450, 600], cur: cur([0, 300, 640], [0.9, 590, 490]) }),
  card(["v09", 10, -0.1], "", { count: { to: 933730.94, dec: 2 }, sub: "Net pay, October" }),

  /* ---- explain every figure */
  ui(["v10", 0, -0.12], "home", [540, 440, 640], { ...EXPL, tr: "blur", cur: cur([0, 300, 640], [0.8, 590, 492]), click: [0.95], swap: { src: "why", t: 1.0 }, b: [560, 440, 600] }),
  ui(["v10", 4, -0.12], "why", [1160, 230, 560], { ...EXPL, tr: "blur", b: [1160, 260, 520] }),
  ui(["v10", 6, -0.12], "why", [1160, 500, 560], { ...EXPL, tr: "blur", b: [1160, 520, 540] }),
  ui(["v10", 9, -0.12], "why", [1160, 520, 520], { ...EXPL, tr: "blur", hl: { x: 950, y: 560, w: 460, h: 100, t: 0.3 } }),
  ui(["v10b", 0, -0.12], "payslip", [640, 620, 760], { ...EXPL, tr: "blur", b: [640, 640, 720] }),
  ui(["v10b", 3, -0.12], "payrun-review", [420, 725, 700], { ...EXPL, tr: "blur", hl: { x: 150, y: 756, w: 330, h: 36, t: 0.3 } }),

  /* ---- salary file */
  ui(["v11", 0, -0.12], "payrun-pay", [430, 540, 640], { ...WPS, tr: "whip", b: [430, 550, 600] }),
  ui(["v11", 4, -0.12], "payrun-check", [920, 450, 820], { ...WPS, tr: "blur", hl: { x: 990, y: 378, w: 190, h: 56, t: 0.3 } }),
  ui(["v11", 10, -0.12], "payrun-review", [560, 510, 900], { ...WPS, tr: "blur", hl: { x: 152, y: 430, w: 1136, h: 164, t: 0.2 } }),
  ui(["v11", 17, -0.12], "payrun-fix", [650, 700, 1000], { ...WPS, tr: "blur", hl: { x: 160, y: 630, w: 1130, h: 150, t: 0.2 } }),

  /* ---- sign-off and audit trail */
  ui(["v12", 0, -0.12], "L6-approve-checked", [1100, 700, 560], { ...SIGN, tr: "whip", cur: cur([0, 960, 650], [0.8, 1108, 732]), click: [0.9], swap: { src: "L8-signed", t: 0.95 } }),
  ui(["v12", 4, -0.12], "L8-signed", [1130, 460, 520], { ...SIGN, tr: "blur", dim: { keys: ["Sign off", "Release"], label: "Two different people", t: 0.35 } }),
  ui(["v12", 8, -0.12], "audit", [640, 330, 800], { ...SIGN, tr: "whip", b: [640, 330, 740] }),
  ui(["v12", 13, -0.12], "audit", [880, 650, 1000], { ...SIGN, tr: "blur", hl: { x: 1190, y: 560, w: 200, h: 260, t: 0.2 } }),
  ui(["v12", 16, -0.12], "audit", [900, 650, 900], { ...SIGN, tr: "blur", b: [900, 660, 860] }),
  ui(["v12b", 0, -0.12], "audit", [600, 340, 700], { ...SIGN, tr: "blur", cur: cur([0, 900, 500], [0.7, 462, 380]), click: [0.8], swap: { src: "audit-checked", t: 0.85 } }),

  /* ---- ledger (the posted journal: debits equal credits) */
  ui(["v13", 0, -0.12], "L8-signed", [1130, 470, 480], { ...LEDG, tr: "whip", b: [1130, 460, 440] }),
  ui(["v13", 3, -0.12], "L10-journal-pr", [700, 330, 900], { ...LEDG, tr: "blur", hl: { x: 262, y: 292, w: 1134, h: 210, t: 0.3 } }),
  ui(["v13", 9, -0.12], "L10b-journal-totals", [830, 650, 1160], { ...LEDG, tr: "blur", hl: { x: 262, y: 676, w: 1134, h: 36, t: 0.3 } }),
  ui(["v13b", 0, -0.12], "bills", [620, 360, 720], { ...LEDG, tr: "blur", b: [620, 380, 680] }),
  ui(["v13b", 4, -0.12], "statement", [800, 440, 1060], { ...LEDG, tr: "blur", hl: { x: 262, y: 440, w: 1134, h: 90, t: 0.3 } }),
  ui(["v13b", 7, -0.12], "statement", [830, 260, 1230], { ...LEDG, tr: "blur", cur: cur([0, 500, 400], [0.8, 1000, 270]) }),

  /* ---- reports */
  ui(["v17", 0, -0.12], "rep-summary", [800, 520, 1060], { ...REP, tr: "mask", b: [800, 520, 1000] }),
  ui(["v17", 3, -0.12], "rep-summary", [830, 660, 1230], { ...REP, tr: "blur", hl: { x: 262, y: 712, w: 560, h: 36, t: 0.2 } }),
  ui(["v17", 5, -0.12], "rep-variance", [830, 330, 1230], { ...REP, tr: "blur", cur: cur([0, 700, 420], [0.7, 1070, 216]), click: [0.8] }),

  /* ---- privacy */
  ui(["v18", 0, -0.12], "home", [1100, 170, 640], { ...PRIV, tr: "whip", cur: cur([0, 760, 300], [0.4, 1195, 60]), click: [0.45], swap: { src: "home-hidden", t: 0.5 } }),
  ui(["v18", 3, -0.12], "home-hidden", [540, 450, 740], { ...PRIV, tr: "blur", b: [540, 450, 680] }),
  ui(["v18", 5, -0.12], "it-pay", [600, 260, 760], { ...PRIV, tr: "blur", b: [600, 260, 700] }),
  ui(["v18", 8, -0.12], "it-pay", [600, 260, 760], { ...PRIV, tr: "blur", hl: { x: 262, y: 190, w: 640, h: 120, t: 0.2 } }),

  /* ---- the UAE workforce */
  ui(["v19", 0, -0.12], "emirati", [700, 290, 900], { ...UAE, tr: "whip", b: [700, 320, 860] }),
  ui(["v19", 3, -0.12], "emirati-scroll", [830, 740, 1230], { ...UAE, tr: "blur", hl: { x: 262, y: 696, w: 1134, h: 140, t: 0.3 } }),
  ui(["v19", 9, -0.12], "pension", [830, 520, 1230], { ...UAE, tr: "blur", b: [830, 500, 1180] }),
  ui(["v19", 13, -0.12], "pension", [830, 600, 1230], { ...UAE, tr: "blur", hl: { x: 1000, y: 470, w: 170, h: 420, t: 0.2 } }),

  /* ---- Arabic and English, desktop and phone */
  ui(["v20", 0, -0.12], "ar-payrun", [1050, 330, 780], { ...ARAB, tr: "whip", b: [1000, 360, 720] }),
  ui(["v20", 2, -0.12], "payrun-review", [330, 330, 780], { ...ARAB, tr: "blur", b: [380, 360, 720] }),
  { k: "hero", at: ["v20", 4, -0.12], src: "home", kind: "browser", idx: 15, tr: "blur" } as HeroShot,
  { k: "hero", at: ["v20", 8, -0.12], src: "phone-home", kind: "phone", idx: 15, tr: "blur" } as HeroShot,

  /* ---- close */
  { k: "mark", at: ["v21", 0, -0.2], big: true } as MarkShot,
  card(["v22", 0, -0.1], "Figures you can *question*,", { size: 9, mode: "rise" }),
  card(["v22", 4, -0.1], "and a trail you can *check*.", { size: 9, mode: "rise", rule: true }),
  { k: "mark", at: 176.4, big: false } as MarkShot,
];
