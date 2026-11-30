import { DEFAULT_SETTINGS, type Contract, type ContractsState, type Hist,
  type Kind, type Obligation, type Step, type Stored } from "./model";
import { clauseOf, templateOf } from "./clauses";
import { renewalDefault, termMonths } from "./dates";

/**
 * The contract register before anyone acts in the demo: ten contracts
 * with fictional counterparties, over every status the register shows,
 * with a few obligations. One ends within 30 days of the demo's day
 * (2026-10-27), one has run out, one waits for sign-off. A contract
 * posts nothing and moves no pay or ledger figure; none of these rows
 * reaches Home (work.ts keeps seeded rows out of the bell and To do).
 * The seed is plain data so the start state stays plain data. An
 * empty "our side" means the company itself: the tenant's name shows.
 */
const HR = "emp-028", GM = "emp-001", MGR = "emp-016", OPS = "emp-027";

interface Row { n: number; en: string; ar: string; kind: Kind;
  who: string; cp: string; owner: string; start: string; end: string;
  auto: boolean; notice: number; value: number | null; tpl: string;
  stored: Stored; steps?: Step[]; reason?: string; note?: string;
  made: string }

const step = (role: Step["role"], personId: string,
  on: string): Step => ({ role, personId, state: "signed-off", on,
  note: "" });
const waiting = (role: Step["role"], personId: string): Step =>
  ({ role, personId, state: "waiting", on: "", note: "" });

const ROWS: readonly Row[] = [
  { n: 1, en: "Corporate account servicing", ar: "خدمة الحسابات المؤسسية",
    kind: "customer", who: "", cp: "Marsa Fresh Foods LLC", owner: HR,
    start: "2025-11-19", end: "2026-11-18", auto: false, notice: 14,
    value: 18_000_000, tpl: "tpl-customer", stored: "signed-off",
    steps: [step("reviewer", HR, "2025-11-10"),
      step("signatory", GM, "2025-11-12")], made: "2025-11-05" },
  { n: 2, en: "Office cleaning services", ar: "خدمات تنظيف المكاتب",
    kind: "supplier", who: "", cp: "Bright Gulf Facilities LLC",
    owner: MGR, start: "2026-02-01", end: "2027-01-31", auto: true,
    notice: 30, value: 4_800_000, tpl: "tpl-supplier",
    stored: "signed-off", steps: [step("reviewer", HR, "2026-01-20"),
      step("signatory", GM, "2026-01-22")], made: "2026-01-15" },
  { n: 3, en: "Branch lease, Al Reem Island", ar: "إيجار الفرع، جزيرة الريم",
    kind: "lease", who: "", cp: "Reem Tower Holdings LLC", owner: GM,
    start: "2026-01-16", end: "2027-01-15", auto: false, notice: 90,
    value: 36_000_000, tpl: "tpl-lease", stored: "signed-off",
    steps: [step("reviewer", HR, "2026-01-06"),
      step("signatory", GM, "2026-01-09")], made: "2026-01-02" },
  { n: 4, en: "Network maintenance", ar: "صيانة الشبكة", kind: "service",
    who: "", cp: "Blue Falcon Systems FZ-LLC", owner: MGR,
    start: "2025-12-21", end: "2026-12-20", auto: true, notice: 30,
    value: 7_200_000, tpl: "tpl-service", stored: "signed-off",
    steps: [step("reviewer", HR, "2025-12-10"),
      step("signatory", GM, "2025-12-12")], made: "2025-12-04" },
  { n: 5, en: "Courier services", ar: "خدمات التوصيل السريع",
    kind: "supplier", who: "", cp: "Swift Desert Couriers LLC",
    owner: OPS, start: "2025-10-01", end: "2026-09-30", auto: false,
    notice: 30, value: 1_500_000, tpl: "tpl-supplier",
    stored: "signed-off", steps: [step("reviewer", HR, "2025-09-22"),
      step("signatory", GM, "2025-09-24")], made: "2025-09-16" },
  { n: 6, en: "Merchant services framework", ar: "إطار خدمات التجار",
    kind: "customer", who: "", cp: "Saffron Bay Restaurants LLC",
    owner: HR, start: "2026-11-15", end: "2027-11-14", auto: true,
    notice: 60, value: null, tpl: "tpl-customer", stored: "in-review",
    steps: [step("reviewer", HR, "2026-10-22"),
      waiting("signatory", GM)], made: "2026-10-20" },
  { n: 7, en: "Confidentiality undertaking, secondment",
    ar: "تعهد سرية، إعارة", kind: "employee", who: "",
    cp: "A seconded colleague (named in the HR file)", owner: HR,
    start: "2026-07-01", end: "2027-06-30", auto: false, notice: 30,
    value: null, tpl: "tpl-employee", stored: "signed-off",
    steps: [step("reviewer", HR, "2026-06-24"),
      step("signatory", GM, "2026-06-26")], made: "2026-06-20" },
  { n: 8, en: "Rack space hosting", ar: "استضافة مساحة رفوف",
    kind: "service", who: "", cp: "Desert Link Hosting FZ-LLC",
    owner: HR, start: "2026-12-01", end: "2027-11-30", auto: false,
    notice: 30, value: null, tpl: "tpl-service", stored: "draft",
    note: "Terms still being discussed.", made: "2026-10-24" },
  { n: 9, en: "Printing supplies", ar: "مستلزمات الطباعة",
    kind: "supplier", who: "", cp: "Gulf Print House LLC", owner: OPS,
    start: "2026-09-01", end: "2027-08-31", auto: false, notice: 30,
    value: 900_000, tpl: "tpl-supplier", stored: "declined",
    steps: [{ ...waiting("reviewer", HR), state: "declined",
      on: "2026-08-25", note: "Terms do not match the quote." }],
    reason: "Terms do not match the quote.", made: "2026-08-20" },
  { n: 10, en: "Temporary storage", ar: "تخزين مؤقت", kind: "lease",
    who: "", cp: "Harbour Storage LLC", owner: OPS, start: "2026-03-01",
    end: "2027-02-28", auto: false, notice: 30, value: 2_400_000,
    tpl: "tpl-lease", stored: "ended", steps: [
      step("reviewer", HR, "2026-02-18"), step("signatory", GM,
        "2026-02-20")], reason: "No longer needed after the move.",
    made: "2026-02-14" },
];

const contractOf = (r: Row): Contract => ({
  id: `con-s${r.n}`, ref: `CON-${String(r.n).padStart(4, "0")}`,
  version: 1, previousId: null, titleEn: r.en, titleAr: r.ar,
  kind: r.kind, ownParty: r.who, counterparty: r.cp, ownerId: r.owner,
  startOn: r.start, endOn: r.end,
  months: Math.max(1, termMonths(r.start, r.end)), autoRenew: r.auto,
  renewalOn: r.auto ? renewalDefault(r.end) : "",
  noticeDays: r.notice, value: r.value, templateId: r.tpl,
  clauseIds: [...(templateOf(r.tpl)?.clauses ?? [])].filter(
    (x) => clauseOf(x) !== undefined), note: r.note ?? "", stored: r.stored,
  steps: r.steps ?? [], reason: r.reason ?? "", by: HR, on: r.made });

const histOf = (c: Contract): Hist[] => {
  const h = (kind: Hist["kind"], by: string, on: string, note = ""): Hist =>
    ({ id: "", contractId: c.id, kind, by, on, note });
  const out: Hist[] = [h("created", HR, c.on)];
  if (c.steps.length > 0) out.push(h("sent", HR, c.on));
  for (const s of c.steps) {
    if (s.state === "signed-off") out.push(h("signed-off", s.personId,
      s.on));
    if (s.state === "declined") out.push(h("declined", s.personId, s.on,
      s.note));
  }
  if (c.stored === "ended") out.push(h("ended", HR, "2026-09-30",
    c.reason));
  return out;
};

const OBS: readonly [number, string, string, string, boolean][] = [
  [1, "Send the renewal proposal to the customer", HR, "2026-10-20",
    false],
  [1, "Confirm the notice position with the General manager", GM,
    "2026-11-04", false],
  [2, "Collect a copy of the supplier's insurance certificate", MGR,
    "2026-12-01", false],
  [3, "Agree the fit-out schedule with the landlord", GM, "2026-10-10",
    false],
  [4, "Hold the quarterly service review", MGR, "2026-11-30", false],
  [4, "Receive the spare parts list", MGR, "2026-10-05", true],
  [7, "Collect the signed undertaking for the HR file", HR, "2026-11-10",
    false],
];

function build(): ContractsState {
  const contracts = ROWS.map(contractOf);
  let n = 0;
  const history = contracts.flatMap(histOf).map((h): Hist =>
    ({ ...h, id: `hist-s${++n}` }));
  const obligations = OBS.map(([c, title, owner, due, done], i):
    Obligation => ({ id: `ob-s${i + 1}`, contractId: `con-s${c}`, title,
    ownerId: owner, dueOn: due, done, doneOn: done ? due : "", by: HR,
    on: "2026-10-01" }));
  return { contracts, obligations, attachments: [], links: [], history,
    settings: { ...DEFAULT_SETTINGS },
    next: { contract: ROWS.length + 1, obligation: OBS.length + 1,
      attachment: 1, link: 1, hist: n + 1 } };
}

export const CONTRACTS_INITIAL: ContractsState = build();
