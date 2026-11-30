import type { Cam, Shot, UiShot } from "./engine";
import { sec } from "./time";

/**
 * The 90-second master: nine scenes at the strategy's timecodes, one idea per shot, each cut tied to the voice
 * (at = [voice line, word index, offset seconds]) or to an absolute second. Product shots are crops of captures:
 * real app captures (kit/public/cap/<name>.png) or video-only screens (v-<page>-s<state>.png, media/launch-film-v3/screens).
 * Cam = [centre x, centre y, visible width] in page px; the window is 1700x800, so visible height = width / 2.125.
 */
const ui = (scene: number, slug: string, at: Shot["at"], src: string, a: Cam, o: Partial<UiShot> = {}): UiShot => ({ k: "ui", scene, slug, at, src, a, ...o });
const PRO = { tag: "PRO-0001" };
const C3 = "One workforce. One clear picture.";
const C3b = "Minutes in. Tasks out.";
const C4 = "From an expiring visa to a paid invoice, on one reference.";
const C5a = "Check before payday.";
const C5b = "Prepare. Sign off. Send.";
const C6 = "Not just the number. The working behind it.";
const C7 = "Your payroll posts to your books.";
const C8 = "Every action has a history.";
/** seconds from a shot's start to a spoken word */
const rel = (shotAt: Shot["at"], word: Shot["at"]) => Math.max(0, sec(word) - sec(shotAt));
const T31: Shot["at"] = ["f3", 0, -0.25];

export const SHOTS: Shot[] = [
  /* ---- 01 The world of business (0-6): the line, no product */
  { k: "flow", scene: 1, slug: "line-splits", at: 0, mode: "draw" },
  { k: "flow", scene: 1, slug: "hours-leave-salaries", at: 1.5, mode: "words" },
  { k: "flow", scene: 1, slug: "why-this-number", at: 3.5, mode: "question" },

  /* ---- 02 The reveal (6-13) */
  { k: "flow", scene: 2, slug: "threads-converge", at: 6.0, mode: "converge" },
  { k: "3d", scene: 2, slug: "structure-fly-through", at: 7.4, seq: "a", f0: 0, f1: 84 },
  { k: "3d", scene: 2, slug: "cards-align", at: 9.3, seq: "a", f0: 84, f1: 143, copy: "PEOPLE. TIME. PAY." },
  { k: "pin", scene: 2, slug: "home-screen", at: 10.6, variant: "panel", src: "home", f0: 0, f1: 71, copy: "One connected experience." },
  { k: "mark", scene: 2, slug: "wordmark", at: 11.9 },

  /* ---- 03 People, meetings and the work that follows (13-24) */
  ui(3, "people-directory", 13.0, "people", [660, 345, 860], { b: [640, 340, 800], copy: C3, cur: [[0.5, 560, 470], [1.4, 430, 395]] }),
  ui(3, "one-record", ["c2", 0, -0.2], "person-aisha", [680, 345, 880], { b: [650, 335, 820], copy: C3, copyKeep: true }),
  ui(3, "book-a-meeting", ["c3", 0, -0.3], "v-meet-scheduler-s1", [1020, 640, 820], {
    b: [1020, 470, 820], mv: [1.3, 1.55], stillAt: 0.97, cur: [[0.1, 1180, 700], [0.55, 912, 616], [1.2, 1290, 812]], click: [0.6, 1.25],
    swaps: [{ src: "v-meet-scheduler-s2", t: 0.62 }, { src: "v-meet-scheduler-s3", t: 1.3 }],
  }),
  ui(3, "minutes", ["c4", 0, -0.8], "v-meet-minutes-s1", [630, 480, 800], { b: [630, 690, 800], mv: [0.5, 1.1], cur: [[0.7, 800, 640], [1.25, 1105, 575]], copy: C3b }),
  ui(3, "become-tasks", ["c4", 3, 0.05], "v-my-week-s1", [690, 500, 900], { b: [690, 498, 880], swaps: [{ src: "v-my-week-s2", t: 0.3 }], copy: C3b, copyKeep: true }),
  ui(3, "each-with-an-owner", ["c5", 0, -0.2], "v-my-week-s2", [690, 498, 880], { b: [690, 498, 860], hl: [{ r: [684, 398, 250, 220], t: 0.25 }], copy: C3b, copyKeep: true }),

  /* ---- 04 The PRO round trip (24-37): the reference stays on screen from the press to the close */
  ui(4, "visa-expires-soon", 24.0, "v-pro-papers-s1", [640, 470, 820], { b: [620, 480, 740], hl: [{ r: [262, 468, 738, 72], t: 0.9 }] }),
  ui(4, "send-to-pro", ["d2", 0, -0.2], "v-pro-papers-s1", [640, 480, 800], {
    b: [650, 490, 780], cur: [[0, 700, 580], [0.7, 926, 504], [0.95, 926, 504], [1.4, 780, 432]], click: [0.8], swaps: [{ src: "v-pro-papers-s2", t: 0.85 }], ...PRO,
  }),
  ui(4, "quotation", ["d3", 0, -0.55], "v-pro-link-s1", [720, 480, 1060], {
    b: [990, 510, 820], mv: [0.3, 1.1], swaps: [{ src: "v-pro-link-s2", t: 0.7 }, { src: "v-pro-link-s3", t: 1.6 }], copy: C4, ...PRO, tagState: "Quotation",
  }),
  ui(4, "two-acceptances", ["d4", 0, -0.35], "v-pro-case-s1", [620, 520, 820], {
    b: [620, 520, 780], swaps: [{ src: "v-pro-case-s2", t: 0.45 }, { src: "v-pro-case-s3", t: 1.1 }], copy: C4, copyKeep: true, ...PRO, tagState: "Accepted",
  }),
  ui(4, "payment-matched", ["d5", 0, -0.35], "v-pro-payable-s1", [660, 450, 820], {
    b: [660, 710, 820], mv: [0.7, 1.3], swaps: [{ src: "v-pro-payable-s2", t: 0.4 }, { src: "v-pro-payable-s3", t: 1.0 }], hl: [{ r: [261, 696, 799, 108], t: 1.1 }], copy: C4, copyKeep: true, ...PRO, tagState: "Paid",
  }),
  ui(4, "invoice-matches", ["d6", 0, -0.35], "v-pro-link-s4", [990, 500, 780], { b: [990, 510, 720], copy: C4, copyKeep: true, ...PRO, tagState: "Invoiced" }),
  ui(4, "closed-on-one-reference", ["d7", 0, -0.25], "v-pro-case-s5", [650, 350, 920], {
    b: [650, 350, 860], swaps: [{ src: "v-pro-case-s6", t: 0.5 }], hl: [{ r: [566, 198, 190, 36], t: 0.7 }], copy: C4, copyKeep: true, ...PRO, tagState: "Closed",
  }),

  /* ---- 05 The payroll moment (37-53) */
  ui(5, "entities-and-currencies", 37.0, "v-payrun-entities-s1", [680, 345, 880], { b: [640, 335, 800] }),
  ui(5, "what-is-missing", ["e2", 0, -0.4], "L1-fix", [480, 720, 820], { b: [480, 720, 760], copy: C5a }),
  ui(5, "iban-corrected", ["e2", 4, 0.1], "L2-iban-form", [520, 740, 820], { b: [520, 740, 780], swaps: [{ src: "L3-iban-filled", t: 0.55 }], copy: C5a, copyKeep: true }),
  ui(5, "ready-for-sign-off", 43.3, "L4-fixed", [500, 425, 820], { b: [500, 420, 790], hl: [{ r: [586, 262, 112, 88], t: 0.4 }], copy: C5a, copyKeep: true }),
  ui(5, "one-person-signs", ["e3", 0, -0.35], "L6-approve-checked", [1110, 620, 760], {
    b: [1170, 410, 540], mv: [0.8, 1.4], cur: [[0, 1010, 640], [0.55, 1108, 732]], click: [0.65], swaps: [{ src: "L8-signed", t: 0.7 }], copy: C5b,
  }),
  ui(5, "another-releases", ["e4", 0, -0.25], "v-payrun-sent-s1", [1160, 440, 620], { b: [1160, 450, 580], hl: [{ r: [962, 452, 300, 80], t: 0.3 }], copy: C5b, copyKeep: true }),
  ui(5, "sent-over-the-banks-channel", ["e5", 0, -0.3], "v-payrun-sent-s1", [590, 420, 700], {
    b: [590, 430, 680], stillAt: 0.3, cur: [[0, 700, 560], [0.9, 505, 496]], click: [1.0], swaps: [{ src: "v-payrun-sent-s2", t: 1.05 }], copy: C5b, copyKeep: true,
  }),
  ui(5, "where-the-channel-is-connected", ["e5", 7, -0.1], "v-payrun-sent-s2", [650, 440, 590], { b: [650, 445, 570], copy: C5b, copyKeep: true }),

  /* ---- 06 Every number has a reason (53-62) */
  ui(6, "figure-explains-itself", 53.0, "v-explain-gratuity-s1", [540, 380, 820], {
    b: [1152, 244, 540], mv: [1.0, 1.6], cur: [[0.1, 760, 470], [0.75, 628, 893 - 300]], click: [0.85], swaps: [{ src: "v-explain-gratuity-s2", t: 0.9 }], copy: C6,
  }),
  ui(6, "rule-inputs-source", ["f2", 0, -0.2], "v-explain-gratuity-s3", [1130, 600, 620], {
    b: [1119, 729, 642], mv: [0.5, 1.2], swaps: [{ src: "v-explain-gratuity-s4", t: 0.7 }], copy: C6, copyKeep: true,
  }),
  {
    k: "multi", scene: 6, slug: "gratuity-pension-dews", at: T31, copy: C6, copyKeep: true,
    panels: [
      { src: "v-explain-gratuity-s4", cam: [1160, 440, 540], box: [110, 210, 560, 650], label: "Gratuity", lit: rel(T31, ["f3", 0, -0.05]), delay: 0 },
      { src: "v-payslip-pension-s2", cam: [1165, 560, 430], box: [680, 210, 560, 650], label: "Pension", lit: rel(T31, ["f3", 1, -0.05]), delay: 2 },
      { src: "v-payslip-dews-s2", cam: [1165, 560, 430], box: [1250, 210, 560, 650], label: "DEWS", lit: rel(T31, ["f3", 2, -0.05]), delay: 4 },
    ],
  },
  ui(6, "pension-rule-source", ["f3", 3, -0.1], "v-payslip-pension-s2", [1100, 600, 680], { b: [1190, 595, 500], mv: [0, 0.7], hl: [{ r: [966, 598, 400, 108], t: 0.6 }], copy: C6, copyKeep: true }),
  // DEWS gets its own focus (strategy scene 06 beat 3: a DIFC employee's DEWS line, with its source)
  ui(6, "dews-rule-source", ["f3", 7, 0.1], "v-payslip-dews-s2", [1100, 600, 680], { b: [1190, 595, 500], mv: [0, 0.7], hl: [{ r: [966, 598, 400, 108], t: 0.6 }], copy: C6, copyKeep: true }),

  /* ---- 07 The finance desk (62-72) */
  ui(7, "posts-to-the-ledger", 62.0, "L0-journals-empty", [828, 470, 1200], { b: [828, 475, 1180], swaps: [{ src: "L9-journals-posted", t: 0.55 }], copy: C7 }),
  ui(7, "journal-posted", ["g1", 2, 0.0], "L10-journal-pr", [620, 330, 790], { b: [612, 325, 770], copy: C7, copyKeep: true }),
  ui(7, "bank-lines-matched", ["g2", 0, -0.2], "v-finance-recon-s1", [828, 535, 1190], {
    b: [828, 540, 1180], swaps: [{ src: "v-finance-recon-s2", t: 0.5 }, { src: "v-finance-recon-s3", t: 1.1 }], copy: C7, copyKeep: true,
  }),
  // strategy scene 07 beat 2: a scanned receipt drops into expense claims with its VAT held until someone decides
  ui(7, "receipt-scanned-vat-held", ["g2", 6, -0.1], "v-expense-scan-s1", [828, 539, 1180], {
    b: [1118, 575, 620], mv: [0.45, 1.0], swaps: [{ src: "v-expense-scan-s2", t: 0.4 }], hl: [{ r: [864, 597, 508, 108], t: 0.95 }], copy: C7, copyKeep: true,
  }),
  ui(7, "vat-pack-prepared", ["g2", 8, -0.25], "v-vat-pack-s1", [828, 405, 1200], { b: [828, 400, 1180], swaps: [{ src: "v-vat-pack-s2", t: 0.5 }], copy: C7, copyKeep: true }),
  ui(7, "e-invoicing-readiness", ["g2", 11, -0.1], "v-sales-invoice-s1", [828, 470, 1200], { b: [828, 470, 1160], swaps: [{ src: "v-sales-invoice-s2", t: 0.4 }], copy: C7, copyKeep: true }),
  ui(7, "beside-your-people", ["g2", 13, 0.1], "v-finance-tiles-s1", [828, 468, 1170], { b: [828, 468, 1150], copy: C7, copyKeep: true }),

  /* ---- 08 One company, many views (72-82) */
  {
    k: "multi", scene: 8, slug: "people-grow", at: 72.0,
    panels: [
      { src: "v-grow-learning-s2", cam: [1212, 372, 360], box: [110, 200, 835, 330], label: "Learning", delay: 0 },
      { src: "v-grow-engagement-s1", cam: [520, 470, 520], box: [975, 200, 835, 330], label: "Engagement", delay: 3 },
      { src: "v-grow-360-s1", cam: [760, 440, 560], box: [110, 610, 835, 330], label: "360 and nine-box", delay: 6 },
      { src: "v-chat-entities-s2", cam: [1010, 442, 760], box: [975, 610, 835, 330], label: "Chat across entities", delay: 9 },
    ],
  },
  {
    // strategy scene 08 beat 2: a scheduled report arrives, and the website and social insights panel opens beside it
    k: "multi", scene: 8, slug: "reports-on-schedule", at: ["h2", 0, -0.2],
    panels: [
      { src: "v-report-scheduled-s2", cam: [505, 520, 530], box: [110, 200, 835, 740], label: "Scheduled reports", delay: 0 },
      { src: "v-insights-s1", cam: [636, 525, 760], box: [975, 200, 835, 740], label: "Website and social insights", delay: 12 },
    ],
  },
  { k: "3d", scene: 8, slug: "audit-chain", at: ["h3", 0, -0.25], seq: "c", f0: 0, f1: 71, copy: C8, stillAt: 0.97, label: { text: "Chain checked", node: 6, t: 0.95 } },
  ui(8, "chain-checked", ["h3", 4, 0.15], "audit-checked", [670, 300, 880], { b: [665, 300, 850], hl: [{ r: [258, 322, 236, 28], t: 0.3 }], copy: C8, copyKeep: true }),
  { k: "pin", scene: 8, slug: "app-icon", at: ["h4", 0, -0.3], variant: "phone", src: "v-phone-springboard-s1", swaps: [{ src: "v-phone-springboard-s2", t: 0.7 }], f0: 0, f1: 47 },
  { k: "pin", scene: 8, slug: "app-goes-with-you", at: ["h4", 4, 0.0], variant: "phone", src: "v-phone-leave-s1", f0: 47, f1: 71, under: "iOS and Android apps  ·  App Store  ·  Google Play" },

  /* ---- 09 Brand finale (82-90) */
  { k: "3d", scene: 9, slug: "lines-converge", at: 82.0, seq: "d", f0: 26, f1: 52 },
  { k: "3d", scene: 9, slug: "wordmark-forms", at: ["i1", 0, -0.1], seq: "d", f0: 52, f1: 95 },
  { k: "end", scene: 9, slug: "end-card", at: 85.6 },
];
