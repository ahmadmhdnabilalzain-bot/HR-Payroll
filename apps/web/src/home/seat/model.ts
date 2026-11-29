import { fils } from "@payroll/engine";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { formatMoney } from "../../i18n/format";
import { areasFor, routeOf } from "../../nav/registry";
import { grantOf, seatOf, type GrantId } from "../../nav/seats";
import { hrefOf } from "../../demo/route";
import { caseViews } from "../../pro/model";
import { CURRENT, resolutionsOf, statusOf } from "../../recon/model";
import { expiryFeed, inTab } from "../../people/expiry/model";
import { daysBetweenIso } from "../../people/papers/model";
import { figures } from "../../demo/figures";
import {
  complianceTile,
  documentsTile,
  governmentTile,
  insuranceTile,
  payrunTile,
  type Tile,
} from "../board/tiles";
import { PayrollBank } from "../../tenant/say";

/**
 * The seat-adaptive Home (daily-work map, section 9, step 1). A person
 * who holds a seat sees, above their own pay day and leave, one board
 * for each seat: the tiles that job works every day, built from the
 * same selectors as the rest of the product (nothing typed here), and
 * the areas the seat opens. No board shows one person's pay.
 */

type Ctx = { d: DemoData; s: DemoState };

export interface SeatBoard {
  grant: GrantId;
  title: string;
  lede: string;
  tiles: Tile[];
}

const plural = (n: number, one: string, many: string): string =>
  `${String(n)} ${n === 1 ? one : many}`;


// Finance --------------------------------------------------------------

/** The bank reconciliation of the pay month: what is left to explain. */
export function reconTile(c: Ctx): Tile {
  const r = c.s.recon;
  const res = c.d.recon.reconcile(CURRENT, {
    resolutions: resolutionsOf(c.s, CURRENT), manual: r.manual,
    rules: r.rules });
  const loaded = r.loaded[CURRENT] !== undefined;
  const status = statusOf({ loaded, open: res.counts.open,
    sent: r.ready[CURRENT] !== undefined,
    signed: r.signed[CURRENT] !== undefined });
  const first = res.exceptions.find((e) => e.resolution === null);
  return { id: "recon", title: "Bank reconciliation",
    count: loaded ? res.counts.open : 0, unit: "open to explain",
    status: status === "open" ? "action" : status === "waiting"
      ? "watch" : "ok",
    worst: status === "waiting"
      ? `${PayrollBank()} statement is not loaded yet`
      : first === undefined ? status === "signed" ? "Signed off"
        : "Every line is explained" : first.title,
    facts: loaded ? [`${String(res.counts.matched)} of ` +
      `${String(res.counts.lines)} lines matched`,
    `${String(res.counts.auto)} matched by a rule`] : [],
    href: hrefOf("pay-run", "recon"), link: "Open reconciliation",
    due: null };
}

/** Expense claims still waiting for a decision. */
export function claimsTile(c: Ctx): Tile {
  const open = c.d.approvalsInbox().filter((a) => a.kind === "expense" &&
    c.s.decided[a.id] === undefined);
  const first = open[0];
  const total = fils(open.reduce((n, a) =>
    n + (a.amountFils ?? 0n), 0n));
  return { id: "claims", title: "Expense claims", count: open.length,
    unit: "waiting for sign-off",
    status: open.length > 0 ? "watch" : "ok",
    worst: first === undefined ? "No claim is waiting"
      : `${first.title.en}${first.amountFils === null ? ""
        : `, ${formatMoney(first.amountFils, "en")}`}`,
    facts: open.length === 0 ? []
      : [`${formatMoney(total, "en")} in total`],
    href: hrefOf("pay-run", "expenses"), link: "Open claims", due: null };
}

/** The month-end steps this seat owns, and where each stands. */
export function closeTile(c: Ctx): Tile {
  const fig = figures(c.d, c.s);
  const signed = c.s.recon.signed[CURRENT] !== undefined;
  const steps = [["Pay run signed off", fig.signedOff],
    ["Bank reconciliation signed off", signed]] as const;
  const left = steps.filter(([, done]) => !done);
  const cal = c.d.payCalendar();
  return { id: "close", title: "Month end", count: left.length,
    unit: "steps left",
    status: left.length === 0 ? "ok" : "watch",
    worst: left[0] === undefined ? "Both steps are done"
      : `Next: ${left[0][0].toLowerCase()}`,
    facts: steps.map(([w, done]) => `${done ? "Done" : "Open"}: ${w}`),
    href: null, link: "", due: left.length === 0 ? null
      : daysBetweenIso(cal.asOf, cal.payday) };
}

// Papers ---------------------------------------------------------------

/** Cases shared with the PRO and what each waits for. */
export function proCasesTile(c: Ctx): Tile {
  const cases = caseViews(c.d, c.s).filter((v) => !v.closed);
  const waiting = cases.filter((v) => v.requests.some((r) =>
    r.answer === null));
  const first = waiting[0] ?? cases[0];
  return { id: "pro-cases", title: "PRO cases", count: cases.length,
    unit: "open", status: waiting.length > 0 ? "action"
      : cases.length > 0 ? "watch" : "ok",
    worst: first === undefined ? "No case is open"
      : `${first.case.ref} with ${first.case.pro.name}`,
    facts: [plural(waiting.length, "case waits for us",
      "cases wait for us")],
    href: hrefOf("people", "papers", "pro"), link: "Open PRO cases",
    due: null };
}

// Compliance -----------------------------------------------------------

const REGULATED = /compliance|aml|credit risk/i;

/**
 * The regulated-role register, as a stub: who holds a regulated job and
 * the company licences in the expiry feed. Licence and qualification
 * dates per person are not held yet; the line says so.
 */
export function regulatedTile(c: Ctx): Tile {
  const staff = c.d.people.people().filter((p) => p.status !== "left" &&
    REGULATED.test(p.role.en));
  const licences = expiryFeed(c.d, c.s).filter((r) => inTab("licences", r));
  const first = licences.find((r) => r.bucket !== "later");
  return { id: "regulated", title: "Regulated roles",
    count: staff.length, unit: "in regulated jobs",
    status: first === undefined ? "ok" : "watch",
    worst: first === undefined ? "No company licence ends soon"
      : `${first.holderName}: ${first.display.kind}, ${first.display.when}`,
    facts: ["Stub: licence dates and training per person are not held " +
      "yet", plural(licences.length, "company licence is tracked",
      "company licences are tracked")],
    href: hrefOf("people", "verify", "expiry"), link: "Open the register",
    due: null };
}

// Branch ---------------------------------------------------------------

/** Who of the branch is at work today (the manager's own branch). */
export function branchTile(c: Ctx): Tile {
  const me = c.d.people.personas().managerId;
  const mine = c.d.people.person(me);
  const branch = mine?.branch.en ?? "";
  const people = c.d.people.people().filter((p) => p.status !== "left" &&
    p.status !== "joining" && p.branch.en === branch);
  const out = new Map(c.d.board.today().out.map((o) => [o.employeeId, o]));
  const away = people.filter((p) => out.has(p.id));
  const first = away[0];
  return { id: "branch", title: `${branch} today`,
    count: people.length - away.length,
    unit: `of ${String(people.length)} at work`,
    status: away.length > 0 ? "watch" : "ok",
    worst: first === undefined ? "Everyone is in"
      : `${first.name.en}: ${out.get(first.id)?.status ?? "away"}`,
    facts: [plural(away.length, "person away", "people away")],
    href: hrefOf("time-off", "today"), link: "Open attendance",
    due: null };
}

// Sections -------------------------------------------------------------

const LEDE: Partial<Record<GrantId, string>> = {
  finance_officer: "The bank, the claims and the month end.",
  accountant: "What you prepare for the finance officer.",
  pro_coordinator: "Papers, cases and letters from the authorities.",
  office_admin: "Papers, cases and the office's own records.",
  compliance_officer: "Expiries, regulated roles and the audit trail.",
  branch_manager: "Your branch, its coverage and its approvals.",
};

function tilesOf(g: GrantId, c: Ctx): Tile[] {
  switch (g) {
    case "finance_officer": return [reconTile(c), claimsTile(c),
      closeTile(c), payrunTile(c)];
    case "accountant": return [reconTile(c), claimsTile(c)];
    case "pro_coordinator":
    case "office_admin": return [documentsTile(c), proCasesTile(c),
      governmentTile(c), insuranceTile(c)];
    case "compliance_officer": return [documentsTile(c),
      complianceTile(c), regulatedTile(c)];
    case "branch_manager": return [branchTile(c)];
    default: return [];
  }
}

/** One board per seat held; a seat with no tiles lists its areas only. */
export function seatBoards(d: DemoData, s: DemoState): SeatBoard[] {
  return s.seatGrants.filter((g) => grantOf(g).status === "demo").map((g) => ({
    grant: g, title: grantOf(g).label.en,
    lede: LEDE[g] ?? grantOf(g).job, tiles: tilesOf(g, { d, s }) }));
}

/** The areas a seat opens that the signed-in person can reach, for the
 * "Your seat opens" list: label and link, in registry order. */
export function seatAreas(d: DemoData, s: DemoState, g: GrantId)
  : { id: string; label: string; href: string }[] {
  const seat = seatOf(s);
  const ids = new Set(grantOf(g).areas);
  const seen = new Set<string>();
  return areasFor(seat).filter((a) => ids.has(a.id)).flatMap((a) => {
    const r = routeOf(a, { data: d, state: s });
    const href = hrefOf(r.section, ...(r.rest ?? []));
    if (seen.has(href)) return [];
    seen.add(href);
    return [{ id: a.id, label: a.label.en, href }];
  });
}
