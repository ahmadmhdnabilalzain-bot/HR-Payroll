import { EngineError } from "../errors";
import {
  EXPENSE_MAP_DEFS,
  NO_TAX_CODE,
  UNDECIDED_TAX_CODE,
  type MapKind,
  type MapRoute,
} from "../rules/expense-map-defs";
import { EXPENSE_MAP_PACKS } from "../rules/expense-map-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";
import { EMPLOYEE_EXPENSE_CASES } from "../tax/employee-expense-defs";
import {
  CODED_ACCOUNT,
  type PostingEventInput,
  type PostingGroup,
  type PostingRule,
  type PostingTerm,
  type RuleLine,
} from "./rules";

export * from "../rules/expense-map-defs";

/**
 * The expense category to ledger account map, pure (LEDGER 24bn). A
 * claim's category names the account its cost starts on; the tax code
 * starts on "Not decided" for every receipt, so the map never decides
 * input tax recovery. A client overrides one key at a time; the
 * overrides are checked by `validateExpenseMap` before they are saved
 * and again before a second person signs them off.
 *
 * A category with no entry never blocks a claim and never silently
 * lands on a wrong account: it posts to the fallback account on "Not
 * decided" and says so in a finding.
 */
export type MapFindingCode =
  | "CATEGORY_NOT_MAPPED" | "ACCOUNT_NOT_OPEN" | "VAT_ON_RATED_KIND";

export interface MapFinding {
  code: MapFindingCode;
  detail: string;
}

export type MapOrigin = "default" | "override" | "fallback";

export interface ExpenseMapEntry {
  code: string;
  account: string;
  /** A tax code of the company's table, or `none` (mileage, per diem). */
  vat: string;
  receipt: boolean;
  route: MapRoute;
  /** A Decision 17 case to check, or null. */
  d17case: string | null;
  kind: MapKind;
  /** Which of the keys came from the client's own override. */
  origin: MapOrigin;
  overriddenKeys: string[];
  findings: MapFinding[];
}

/** The keys a category carries, in the order the screen shows them. */
export const MAP_FIELDS = ["account", "vat", "receipt", "route",
  "d17case"] as const;
export type MapField = (typeof MAP_FIELDS)[number];

export const mapKey = (code: string, field: MapField | "fallback"): string =>
  field === "fallback" ? "map.fallback.account"
    : `map.${code}.${field}`;

export type MapOverrides = Readonly<Record<string, ParamValue>>;

const CODE = /^[a-z][a-z0-9-]{0,31}$/;
const KEY =
  /^map\.([a-z][a-z0-9-]{0,31})\.(account|vat|receipt|route|d17case)$/;
const ROUTES: readonly string[] = ["claim", "ap-first"];
const D17: readonly string[] = EMPLOYEE_EXPENSE_CASES.map((c) => c.case);

const kindOfDef = (code: string): MapKind | null =>
  EXPENSE_MAP_DEFS.find((d) => d.code === code)?.kind ?? null;

/** True for a category the product ships a starting entry for. */
export const isShippedCategory = (code: string): boolean =>
  EXPENSE_MAP_DEFS.some((d) => d.code === code);

const pick = (pack: RulePack, key: string, o: MapOverrides | undefined):
  ParamValue | null => {
  if (o !== undefined && Object.hasOwn(o, key)) return o[key]!;
  return Object.hasOwn(pack.params, key)
    ? requireParam(pack, key).value : null;
};

/**
 * The map entry of one category on a date, with the client's overrides.
 * An unknown category (no account key in the pack or the overrides)
 * falls back, with a finding; it never throws.
 */
export function resolveExpenseMap(code: string, onDate: string,
  overrides?: MapOverrides, packs: readonly RulePack[] = EXPENSE_MAP_PACKS)
  : ExpenseMapEntry {
  const pack = selectPack(packs, onDate);
  const account = CODE.test(code) && code !== "fallback"
    ? pick(pack, mapKey(code, "account"), overrides) : null;
  if (account === null) {
    const fb = requireParam(pack, "map.fallback.account",
      overrides as Record<string, ParamValue> | undefined);
    return { code, account: String(fb.value), vat: UNDECIDED_TAX_CODE,
      receipt: true, route: "claim", d17case: null, kind: "receipt",
      origin: "fallback", overriddenKeys: fb.overridden
        ? [mapKey(code, "fallback")] : [],
      findings: [{ code: "CATEGORY_NOT_MAPPED", detail: code }] };
  }
  const get = (f: MapField): ParamValue | null =>
    pick(pack, mapKey(code, f), overrides);
  const kind = kindOfDef(code) ?? "receipt";
  const overridden = MAP_FIELDS.map((f) => mapKey(code, f)).filter((k) =>
    overrides !== undefined && Object.hasOwn(overrides, k));
  const route = String(get("route") ?? "claim");
  const d17 = String(get("d17case") ?? "");
  return { code, account: String(account),
    vat: String(get("vat") ?? UNDECIDED_TAX_CODE),
    receipt: get("receipt") !== false,
    route: route === "ap-first" ? "ap-first" : "claim",
    d17case: d17 === "" ? null : d17, kind,
    origin: overridden.length > 0 ? "override" : "default",
    overriddenKeys: overridden, findings: [] };
}

/** What the map needs to know of an account (the chart's own facts). */
export interface MapAccountFacts {
  type: string;
  class: string;
  active: boolean;
}

export type MapIssueCode =
  | "KEY_UNKNOWN" | "VALUE_TYPE" | "ACCOUNT_UNKNOWN" | "ACCOUNT_INACTIVE"
  | "ACCOUNT_NOT_EXPENSE" | "ACCOUNT_PAY_CONFIDENTIAL" | "TAX_CODE_UNKNOWN"
  | "VAT_FIXED_BY_KIND" | "NO_TAX_CODE_ON_RECEIPT" | "ROUTE_UNKNOWN"
  | "D17_CASE_UNKNOWN";

export interface MapIssue {
  key: string;
  code: MapIssueCode;
  detail: string;
}

export interface MapContext {
  accounts: ReadonlyMap<string, MapAccountFacts>;
  /** The company's tax code table. */
  taxCodes: ReadonlySet<string>;
  /** A company's own category kind; the shipped kinds are known. */
  kindOf?: (code: string) => MapKind | null;
}

function accountIssues(key: string, value: ParamValue,
  ctx: MapContext): MapIssue[] {
  if (typeof value !== "string") {
    return [{ key, code: "VALUE_TYPE", detail: "account" }];
  }
  const a = ctx.accounts.get(value);
  const bad = (code: MapIssueCode): MapIssue[] =>
    [{ key, code, detail: value }];
  if (a === undefined) return bad("ACCOUNT_UNKNOWN");
  if (!a.active) return bad("ACCOUNT_INACTIVE");
  if (a.type !== "expense") return bad("ACCOUNT_NOT_EXPENSE");
  if (a.class === "pay-confidential") return bad("ACCOUNT_PAY_CONFIDENTIAL");
  return [];
}

function vatIssues(key: string, code: string, value: ParamValue,
  ctx: MapContext): MapIssue[] {
  if (typeof value !== "string") {
    return [{ key, code: "VALUE_TYPE", detail: "vat" }];
  }
  const kind = (ctx.kindOf ?? kindOfDef)(code) ?? "receipt";
  const rated = kind !== "receipt";
  if (rated && value !== NO_TAX_CODE) {
    return [{ key, code: "VAT_FIXED_BY_KIND", detail: kind }];
  }
  if (!rated && value === NO_TAX_CODE) {
    return [{ key, code: "NO_TAX_CODE_ON_RECEIPT", detail: code }];
  }
  if (!rated && !ctx.taxCodes.has(value)) {
    return [{ key, code: "TAX_CODE_UNKNOWN", detail: value }];
  }
  return [];
}

/**
 * Checks a set of overrides, key by key, the way the rule dry run checks
 * a posting rule: the account exists, is open, is an expense and is not
 * pay-confidential; the tax code is in the company's table (and `none`
 * only for mileage and per diem); the route and the Decision 17 case
 * are known. Returns every issue; an empty list means it may be saved.
 */
export function validateExpenseMap(overrides: MapOverrides,
  ctx: MapContext): MapIssue[] {
  const out: MapIssue[] = [];
  for (const [key, value] of Object.entries(overrides)) {
    if (key === "map.fallback.account") {
      out.push(...accountIssues(key, value, ctx));
      continue;
    }
    const m = KEY.exec(key);
    if (m === null) {
      out.push({ key, code: "KEY_UNKNOWN", detail: key });
      continue;
    }
    const [, code, field] = m as unknown as [string, string, MapField];
    if (field === "account") out.push(...accountIssues(key, value, ctx));
    else if (field === "vat") out.push(...vatIssues(key, code, value, ctx));
    else if (field === "receipt") {
      if (typeof value !== "boolean") {
        out.push({ key, code: "VALUE_TYPE", detail: "receipt" });
      }
    } else if (field === "route") {
      if (typeof value !== "string" || !ROUTES.includes(value)) {
        out.push({ key, code: "ROUTE_UNKNOWN", detail: String(value) });
      }
    } else if (typeof value !== "string" ||
      (value !== "" && !D17.includes(value))) {
      out.push({ key, code: "D17_CASE_UNKNOWN", detail: String(value) });
    }
  }
  return out;
}

/** The overrides that changed from `base` to `next`: key and both values. */
export function mapChanges(base: MapOverrides, next: MapOverrides):
  { key: string; from: ParamValue | null; to: ParamValue | null }[] {
  const keys = [...new Set([...Object.keys(base), ...Object.keys(next)])]
    .sort();
  return keys.flatMap((key) => {
    const from = Object.hasOwn(base, key) ? base[key]! : null;
    const to = Object.hasOwn(next, key) ? next[key]! : null;
    return from === to ? [] : [{ key, from, to }];
  });
}

/* ------------------------------------------------------------------ *
 * The claim journal, through the engine's own posting rules.
 * ------------------------------------------------------------------ */

const line = (side: RuleLine["side"], account: string, term: PostingTerm,
  dimension: RuleLine["dimension"]): RuleLine =>
  ({ account, side, term, dimension });

/**
 * A signed-off claim (Appendix B): expense net to the coded account,
 * the VAT shown on the receipt to 1415 "held pending", the total owed
 * to 2130. Zero VAT leaves the VAT line out. There is no claim event in
 * the engine's event list (the database pins that list), so the rule
 * reads the bill event's shape with the credit on 2130; the rule is
 * held as data here and never saved as a company rule.
 */
export const EXPENSE_CLAIM_RULE: PostingRule = { id: "expense-claim",
  version: 1, event: "bill", series: "EX", effectiveFrom: "2000-01-01",
  lines: [line("debit", CODED_ACCOUNT, "bill.net", "coded"),
    line("debit", "1415", "bill.vat", "none"),
    line("credit", "2130", "bill.gross", "none")] };

/** A claim repaid, with the run or separately: 2130 cleared to 1090. */
export const EXPENSE_PAID_RULE: PostingRule = { id: "expense-paid",
  version: 1, event: "bill", series: "EP", effectiveFrom: "2000-01-01",
  lines: [line("debit", "2130", "bill.gross", "none"),
    line("credit", "1090", "bill.gross", "none")] };

export interface ClaimLineIn {
  /** The claim's category code. */
  category: string;
  /** Net of the line, in fils. */
  net: bigint;
  /** The VAT shown on the receipt, in fils; 0 when none was entered. */
  vat: bigint;
}

export interface ClaimPosting {
  event: PostingEventInput;
  /** One entry per line: where it went and why. */
  entries: ExpenseMapEntry[];
  findings: MapFinding[];
}

/**
 * Turns a claim's lines into the engine's posting event: one group per
 * account and tax code. Never invents VAT: only the amount entered goes
 * to 1415. A category with no entry goes to the fallback account with a
 * finding; a closed or unknown account is also a finding, and the
 * caller decides what to do (the demo shows it).
 */
export function expenseClaimPosting(lines: readonly ClaimLineIn[],
  onDate: string, overrides?: MapOverrides,
  open?: (account: string) => boolean): ClaimPosting {
  const groups = new Map<string, PostingGroup & { account: string }>();
  const entries: ExpenseMapEntry[] = [];
  const findings: MapFinding[] = [];
  for (const l of lines) {
    if (l.net < 0n || l.vat < 0n) {
      throw new EngineError("NEGATIVE_CLAIM_AMOUNT",
        "a claim line is never negative", { category: l.category });
    }
    const e = resolveExpenseMap(l.category, onDate, overrides);
    const f: MapFinding[] = [...e.findings];
    if (open !== undefined && !open(e.account)) {
      f.push({ code: "ACCOUNT_NOT_OPEN", detail: e.account });
    }
    if (e.kind !== "receipt" && l.vat > 0n) {
      f.push({ code: "VAT_ON_RATED_KIND", detail: l.category });
    }
    entries.push({ ...e, findings: f });
    findings.push(...f);
    const taxCode = e.vat === NO_TAX_CODE ? null : e.vat;
    const key = `${e.account}|${taxCode ?? ""}`;
    const g = groups.get(key) ?? { department: null, headcount: 1,
      account: e.account, taxCode, terms: {} };
    const t = g.terms as Partial<Record<PostingTerm, bigint>>;
    t["bill.net"] = (t["bill.net"] ?? 0n) + l.net;
    t["bill.vat"] = (t["bill.vat"] ?? 0n) + l.vat;
    t["bill.gross"] = (t["bill.gross"] ?? 0n) + l.net + l.vat;
    groups.set(key, g);
  }
  return { event: { event: "bill", groups: [...groups.values()] },
    entries, findings };
}

/** The repaid event for a total: the paid rule reads `bill.gross`. */
export function expensePaidEvent(total: bigint): PostingEventInput {
  return { event: "bill", groups: [{ department: null, headcount: 1,
    terms: { "bill.gross": total } }] };
}
