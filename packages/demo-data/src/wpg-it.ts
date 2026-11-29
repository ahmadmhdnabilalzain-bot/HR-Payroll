import { addDays, fils, type Fils } from "@payroll/engine";
import { AS_OF } from "./calendar";
import type { DemoCompany } from "./types";
import type {
  RequestTemplate,
  RequestTypeId,
  SignStepRule,
  WhoSignsRow,
} from "./wpf-signing";
import { codePrefix, landmark, placeLabel, placeShort } from "./workforce";

/**
 * IT requests (owner's request: "if staff request something like a new
 * monitor"). Six request types that ride the same who-signs table and
 * request catalogue as letters: the line manager signs for equipment
 * above a cost class, then the IT manager fulfils. FICTIONAL: invented
 * makes and models, invented stock, invented asset tags. Cost is shown
 * to people as a class (A, B, C), never as pay.
 */

export type ItRequestType = "it-equipment" | "it-replace" | "it-software" |
  "it-access" | "it-fault" | "it-other";

export const IT_TYPES: readonly ItRequestType[] = ["it-equipment",
  "it-replace", "it-software", "it-access", "it-fault", "it-other"];

export const isItType = (t: string): t is ItRequestType =>
  (IT_TYPES as readonly string[]).includes(t);

/** The drop-downs the IT forms add to the catalogue's fields. */
export type ItField = "kind" | "model" | "reason" | "urgency" | "needed" |
  "site" | "fault" | "held" | "target" | "rights" | "topic" | "note";

export const IT_FIELD_TEXT: Record<ItField, string> = {
  kind: "What you need", model: "Model", reason: "Why you need it",
  urgency: "How urgent", needed: "Needed by", site: "Deliver to",
  fault: "What is wrong", held: "Which one", target: "System or folder",
  rights: "Rights needed", topic: "What it is about",
  note: "Note (optional)" };

/* ---------------------------------------------------------------- *
 * Kinds, cost classes and the model list
 * ---------------------------------------------------------------- */

export type ItKind = "monitor" | "laptop" | "keyboard-mouse" | "headset" |
  "phone" | "docking";

export const IT_KINDS: readonly ItKind[] = ["monitor", "laptop",
  "keyboard-mouse", "headset", "phone", "docking"];

export const IT_KIND_TEXT: Record<ItKind, string> = { monitor: "Monitor",
  laptop: "Laptop", "keyboard-mouse": "Keyboard and mouse",
  headset: "Headset", phone: "Phone", docking: "Docking station" };

export const KIND_CODE: Record<ItKind, string> = { monitor: "MON",
  laptop: "LAP", "keyboard-mouse": "KBM", headset: "HDS", phone: "PHN",
  docking: "DOC" };

export type CostClass = "A" | "B" | "C";

export const COST_CLASS_TEXT: Record<CostClass, string> = {
  A: "Class A, low cost", B: "Class B, mid cost", C: "Class C, high cost" };

/** A class ends at its limit; the line manager signs above class A. */
export const CLASS_A_MAX: Fils = fils(50000n);
export const CLASS_B_MAX: Fils = fils(300000n);

export const costClassOf = (cost: Fils): CostClass =>
  cost <= CLASS_A_MAX ? "A" : cost <= CLASS_B_MAX ? "B" : "C";

export interface ItModel { id: string; kind: ItKind; name: string;
  cost: Fils; costClass: CostClass }

const m = (id: string, kind: ItKind, name: string, aed: number)
  : ItModel => ({ id, kind, name, cost: fils(BigInt(aed) * 100n),
  costClass: costClassOf(fils(BigInt(aed) * 100n)) });

export const IT_MODELS: readonly ItModel[] = [
  m("mon-24", "monitor", "Vista 24-inch monitor", 450),
  m("mon-27", "monitor", "Vista 27-inch monitor", 900),
  m("mon-32", "monitor", "Vista 32-inch curved monitor", 1800),
  m("lap-13", "laptop", "Nimbus 13 light laptop", 3400),
  m("lap-14", "laptop", "Nimbus 14 standard laptop", 4200),
  m("lap-16", "laptop", "Nimbus 16 performance laptop", 6800),
  m("kbm-std", "keyboard-mouse", "Keyra wireless set", 180),
  m("kbm-erg", "keyboard-mouse", "Keyra ergonomic set", 420),
  m("hds-usb", "headset", "Aria USB headset", 260),
  m("hds-anc", "headset", "Aria noise-cancelling headset", 780),
  m("phn-5", "phone", "Tala 5 handset", 1900),
  m("phn-7", "phone", "Tala 7 handset", 3300),
  m("doc-8", "docking", "Port 8 docking station", 650),
  m("doc-12", "docking", "Port 12 docking station", 1150),
];

export const modelsOf = (kind: ItKind): ItModel[] =>
  IT_MODELS.filter((x) => x.kind === kind);

export const modelByName = (name: string): ItModel | undefined =>
  IT_MODELS.find((x) => x.name === name);

export const modelById = (id: string): ItModel | undefined =>
  IT_MODELS.find((x) => x.id === id);

export interface ItSoftware { name: string; cost: Fils; costClass: CostClass }

const sw = (name: string, aed: number): ItSoftware => ({ name,
  cost: fils(BigInt(aed) * 100n),
  costClass: costClassOf(fils(BigInt(aed) * 100n)) });

export const IT_SOFTWARE: readonly ItSoftware[] = [
  sw("Document editor licence", 300), sw("PDF editor licence", 420),
  sw("Data analysis licence", 1400), sw("Design tool licence", 2200),
  sw("Remote meeting licence", 350)];

/** The cost of whatever the choices name (0 when nothing is priced). */
export function costOfChoices(c: Partial<Record<string, string>>): Fils {
  const hit = modelByName(c["model"] ?? "") ?? IT_SOFTWARE.find((x) =>
    x.name === (c["model"] ?? ""));
  return hit?.cost ?? fils(0n);
}

/* ---------------------------------------------------------------- *
 * Drop-down lists
 * ---------------------------------------------------------------- */

/** A function: the sites are named in the tenant's words. */
export const IT_SITES = (): readonly string[] => [
  placeLabel("hq-abu-dhabi"), placeShort("br-khalidiya"),
  placeShort("br-al-ain")];

export const SITE_OF_LOCATION: Record<string, string> = {
  get "hq-abu-dhabi"() { return IT_SITES()[0]!; },
  get "br-khalidiya"() { return IT_SITES()[1]!; },
  get "br-al-ain"() { return IT_SITES()[2]!; } };

export const IT_URGENCY: readonly string[] = ["Normal, within two weeks",
  "Low, within a month", "High, this week", "Urgent, today or tomorrow"];

const REASONS: Record<ItRequestType, readonly string[]> = {
  "it-equipment": ["New joiner", "Move to a new desk", "Extra screen " +
    "for my work", "Working from the branch", "Cover for a colleague"],
  "it-replace": ["Broken", "Old and slow", "Lost or stolen",
    "Battery or charger fault"],
  "it-software": ["New duties", "Project work", "Covering a colleague",
    "Licence ran out"],
  "it-access": ["New duties", "Project work", "Covering a colleague",
    "No longer needed"],
  "it-fault": ["Stopped working", "Slow or jammed", "Needs a refill",
    "Wrong settings"],
  "it-other": ["Cannot sign in", "Need advice", "Something else"],
};

export const IT_FAULTS: readonly string[] = ["Does not switch on",
  "Screen fault", "Battery or charger fault", "Slow or freezing",
  "Physical damage", "Keys or buttons not working"];

export const IT_TARGETS: readonly string[] = ["Shared folder: Finance",
  "Shared folder: Operations", "Shared folder: Credit", "Shared " +
  "folder: Branch forms", "Credit workflow", "Payments desk",
  "Core banking (read only)"];

export const IT_RIGHTS: readonly string[] = ["Read only",
  "Read and edit", "Owner of the folder"];

export const IT_PLACES = (): readonly string[] => [
  "Printer, head office floor 2",
  `Printer, ${placeShort("br-khalidiya")}`,
  `Printer, ${placeShort("br-al-ain")}`,
  "Meeting room Marina", `Meeting room ${landmark()}`,
  "Meeting room Yas"];

export const IT_TOPICS: readonly string[] = ["Account or password",
  "Network or wifi", "Phone line", "Something else"];

/** Dates the employee may need it by (ISO), from the demo's today. */
export const neededOptions = (asOf: string = AS_OF): string[] =>
  [3, 7, 14, 21, 30].map((n) => addDays(asOf, n));

/** The list behind one IT drop-down. `held` is filled by the screen. */
export function itOptions(field: ItField, type: string): string[] {
  const t = type as ItRequestType;
  switch (field) {
    case "kind": return type === "it-fault" ? [...IT_PLACES()]
      : IT_KINDS.map((k) => IT_KIND_TEXT[k]);
    case "model": return type === "it-software"
      ? IT_SOFTWARE.map((x) => x.name) : IT_MODELS.map((x) => x.name);
    case "reason": return [...(REASONS[t] ?? REASONS["it-other"])];
    case "urgency": return [...IT_URGENCY];
    case "needed": return neededOptions();
    case "site": return [...IT_SITES()];
    case "fault": return [...IT_FAULTS];
    case "held": return [];
    case "target": return [...IT_TARGETS];
    case "rights": return [...IT_RIGHTS];
    case "topic": return [...IT_TOPICS];
    case "note": return [];
  }
}

/* ---------------------------------------------------------------- *
 * Who signs, and the templates
 * ---------------------------------------------------------------- */

const st = (role: SignStepRule["role"], days = 1,
  onlyAbove: Fils | null = null): SignStepRule =>
  ({ role, turnaroundDays: days, onlyAbove });

const row = (type: ItRequestType, label: string, steps: SignStepRule[],
  slaDays: number): WhoSignsRow => ({ type, label, group: "it",
  steps, verb: "sign off", owner: "it", informed: ["line-manager"],
  slaDays });

/** Rows appended to the who-signs table. */
export const IT_WHO_SIGNS: readonly WhoSignsRow[] = [
  row("it-equipment", "New equipment",
    [st("line-manager", 1, CLASS_A_MAX), st("it", 3)], 5),
  row("it-replace", "Replace faulty equipment", [st("it", 2)], 3),
  row("it-software", "Software or licence",
    [st("line-manager", 1, CLASS_A_MAX), st("it", 2)], 4),
  row("it-access", "Access to a system or folder",
    [st("line-manager"), st("it", 2)], 3),
  row("it-fault", "Printer or meeting-room problem", [st("it", 1)], 2),
  row("it-other", "Other IT request", [st("it", 2)], 3),
];

export const IT_ITEM_OWNERS = [{ item: "it-low-stock",
  label: "IT stock below its reorder level", owner: "it" as const,
  informed: [] as never[], slaDays: 5 }];

const f = (id: ItRequestType, name: string, summary: string,
  fields: RequestTemplate["fields"]): RequestTemplate => ({
  id: `tpl-${id}`, name, group: "it", signing: id as RequestTypeId,
  body: "{employee name}, {job title}, asks IT for this.",
  letterhead: "plain", fields, showsPay: false,
  audience: "everyone", turnaroundDays: null, published: true, summary });

const COMMON: RequestTemplate["fields"] = ["urgency", "needed", "site"];

export const IT_TEMPLATES: readonly RequestTemplate[] = [
  f("it-equipment", "New equipment",
    "A monitor, laptop, keyboard and mouse, headset, phone or dock.",
    ["kind", "model", "reason", ...COMMON]),
  f("it-replace", "Replace faulty equipment",
    "Something you hold is broken or too old.",
    ["held", "fault", ...COMMON]),
  f("it-software", "Software or licence",
    "A licence for a tool you need for your work.",
    ["model", "reason", ...COMMON]),
  f("it-access", "Access to a system or folder",
    "A shared folder or system. For a role change use Access or a " +
    "role change.", ["target", "rights", "reason", "urgency", "needed"]),
  f("it-fault", "Printer or meeting-room problem",
    "A printer, screen or phone in a room is not working.",
    ["kind", "fault", "urgency", "site"]),
  f("it-other", "Other IT request",
    "Anything else for IT: a sign-in problem, advice.",
    ["topic", "urgency", "needed", "site"]),
];

/** "only above class A" for an IT row's cost step; null for others. */
export function itConditionText(type: RequestTypeId, above: Fils)
  : string | null {
  if (!isItType(type)) return null;
  return above >= CLASS_B_MAX ? "only above class B"
    : "only above class A";
}

/** An IT request ends with IT, and starts with the line manager or IT. */
export function itCheckSteps(type: RequestTypeId,
  steps: readonly SignStepRule[]): string | null {
  if (!isItType(type)) return null;
  const last = steps.at(-1)?.role;
  if (last !== "it" && last !== "it-officer") {
    return "An IT request ends with IT, who fulfil it.";
  }
  if (steps.some((s) => s.role === "hr" || s.role === "gm") &&
    type === "it-fault") return "A printer problem goes straight to IT.";
  return null;
}

/* ---------------------------------------------------------------- *
 * Stock, the IT team and the equipment people hold
 * ---------------------------------------------------------------- */

export interface ItStockItem { itemId: string; inStock: number;
  reserved: number; reorderLevel: number }

const stock = (itemId: string, inStock: number, reserved: number,
  reorderLevel: number): ItStockItem => ({ itemId, inStock, reserved,
  reorderLevel });

/** Every item is above its reorder level at the start. */
export const IT_STOCK: readonly ItStockItem[] = [
  stock("mon-24", 9, 1, 4), stock("mon-27", 6, 1, 3),
  stock("mon-32", 3, 0, 2), stock("lap-13", 4, 0, 3),
  stock("lap-14", 8, 2, 4), stock("lap-16", 3, 0, 2),
  stock("kbm-std", 14, 0, 6), stock("kbm-erg", 5, 0, 3),
  stock("hds-usb", 9, 1, 5), stock("hds-anc", 4, 0, 3),
  stock("phn-5", 5, 0, 3), stock("phn-7", 3, 0, 2),
  stock("doc-8", 7, 1, 3), stock("doc-12", 4, 0, 3),
];

export interface ItTechnician { id: string; name: string; title: string;
  /** Set when the technician is on the staff list. */
  employeeId: string | null }

const TEAM: readonly [string, string, string][] = [
  ["itt-2", "Noor Qasim", "Support technician"],
  ["itt-3", "Dev Malhotra", "Support technician"],
  ["itt-4", "Layla Mansour", "Network technician"]];

/** The IT manager's team: a systems engineer and three technicians. */
export function itTeam(c: DemoCompany): ItTechnician[] {
  const eng = c.employees.find((e) => e.jobKey === "systems-engineer" &&
    e.leavingDate === null);
  return [...(eng === undefined ? [] : [{ id: "itt-1",
    name: eng.fullName, title: "Systems engineer",
    employeeId: eng.id }]),
  ...TEAM.map(([id, name, title]) => ({ id, name, title,
    employeeId: null }))];
}

export interface ItAsset { tag: string; serial: string; modelId: string;
  employeeId: string; since: string }

/** Equipment people already hold: a laptop each, a screen for some. */
export function seedAssets(c: DemoCompany): ItAsset[] {
  const out: ItAsset[] = [];
  const staff = c.employees.filter((e) => e.leavingDate === null ||
    e.leavingDate > AS_OF);
  const old = (e: { joiningDate: string }): string =>
    e.joiningDate < "2019-01-01" ? "2019-01-01" : e.joiningDate;
  staff.forEach((e, i) => {
    const on = (kind: ItKind, id: string, n: number, since: string)
      : void => {
      out.push({ tag: `${codePrefix()}-${KIND_CODE[kind]}-${String(
        1000 + n).padStart(4, "0")}`, serial: `ZS-${id.toUpperCase()}-${100000 +
        ((n * 7919) % 899999)}`, modelId: id, employeeId: e.id, since });
    };
    on("laptop", e.grade >= 7 ? "lap-16" : "lap-14", i * 3, old(e));
    if (i % 2 === 0) on("monitor", "mon-24", i * 3 + 1, old(e));
    if (i % 5 === 0) on("headset", "hds-usb", i * 3 + 2, old(e));
  });
  return out;
}

/** Years before the demo's today a laptop is "old" and worth replacing. */
export const OLD_AFTER_YEARS = 4;

export interface ItSuggestion { kind: ItKind; modelId: string;
  why: string }

const KIT: readonly ItKind[] = ["laptop", "monitor", "docking", "headset",
  "keyboard-mouse"];

/**
 * The likely item and model for a person: the first thing on the
 * standard kit they do not hold; the model follows the grade (senior
 * grades get the larger one). Nothing is ordered by this.
 */
export function suggestItem(grade: number, held: readonly ItKind[])
  : ItSuggestion {
  const kind = KIT.find((k) => !held.includes(k)) ?? "headset";
  const list = modelsOf(kind);
  const pick = grade >= 7 ? list[list.length - 1]! : list[0]!;
  return { kind, modelId: pick.id, why: held.length === 0
    ? "The standard kit starts with a laptop."
    : `You hold no ${IT_KIND_TEXT[kind].toLowerCase()} and the ` +
      "standard kit includes one." };
}
