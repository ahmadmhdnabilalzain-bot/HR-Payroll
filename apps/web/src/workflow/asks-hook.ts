import { AS_OF } from "@payroll/demo-data";
import type { Ask, AskMark } from "../demo/asks-state";
import type { ChainStep, SignRole } from "../demo/data/signing-types";
import type { DemoData } from "../demo/data/types";
import { fils } from "@payroll/engine";
import { formatMoney } from "../i18n/format";
import { condText, whoText, type Words } from "./describe";
import { activeSteps, groupCount, personOf, progress, routeOf }
  from "./engine";
import type { WorkflowSlice } from "./state";
import type {
  ChainDef,
  Directory,
  RouteStep,
  StepDef,
  WfRoute,
} from "./types";
import { wiredType } from "./wired";
import { sayIn } from "./words";

/**
 * Where the request engine meets the workflow builder. A request type
 * the company switched to "custom" is routed by its built chain; every
 * other request keeps its fixed chain, untouched (this returns null).
 * The custom route is frozen on the request as `wf` with ordinary chain
 * steps, so the To do rows, the record page and the audit trail treat
 * it like any other request.
 */

/** People and roles of the demo company, for the engine. */
export function directoryOf(d: DemoData, lang: "en" | "ar" = "en")
  : Directory {
  return {
    holder: (role, subjectId) => d.signing.chain("noc", subjectId,
      [{ role: role as SignRole, turnaroundDays: 1, onlyAbove: null }])
      .steps[0]?.personId ?? null,
    name: (id) => d.people.person(id)?.name[lang] ?? id,
  };
}

/** The chain in force for a type: built, switched on and wired. */
export function liveChain(s: WorkflowSlice, type: string): ChainDef | null {
  const def = s.wfChains[type];
  return def === undefined || !def.on || def.steps.length === 0 ||
    wiredType(type) === null ? null : def;
}

const SIGN_ROLES = new Set(["hr", "hr-officer", "gm", "deputy",
  "line-manager", "it", "it-officer"]);

function chainStep(d: DemoData, r: RouteStep): ChainStep {
  const role = (r.who.kind === "role" && SIGN_ROLES.has(r.who.id)
    ? r.who.id : "hr") as SignRole;
  const id = r.personId ?? "";
  return { order: r.order, role, roleText: r.who.kind === "role"
    ? d.signing.roleText[role] : "Named person", personId: id,
  name: r.name, title: d.people.person(id)?.role.en ?? "",
  delegateRole: role, delegateId: null, delegateName: null,
  turnaroundDays: r.escalate?.days ?? 1, standIn: null, condition: null };
}

export interface CustomRoute {
  route: WfRoute;
  chain: ChainStep[];
  workingDays: number;
}

/** The custom route for a request, or null: use the fixed chain. */
export function customRoute(d: DemoData, s: WorkflowSlice, type: string,
  employeeId: string, amount: bigint | null): CustomRoute | null {
  const def = liveChain(s, type);
  const wired = wiredType(type);
  if (def === null || wired === null) return null;
  const route = routeOf(def, wired.requestOf(d, employeeId, amount),
    directoryOf(d));
  const chain = activeSteps(route).map((r) => chainStep(d, r));
  return { route, chain, workingDays: Math.max(1, groupCount(route)) };
}

/**
 * What a request form says before sending, on a custom route: the steps
 * that always apply, then the conditional ones with their condition.
 * Null when the type follows its fixed chain.
 */
export function customRouteText(d: DemoData, s: WorkflowSlice,
  type: string, employeeId: string): string | null {
  const def = liveChain(s, type);
  const wired = wiredType(type);
  if (def === null || wired === null) return null;
  const req = wired.requestOf(d, employeeId, null);
  const dir = directoryOf(d);
  const t = englishWords(d);
  const name = (st: StepDef): string => {
    const id = personOf(st.who, req, dir);
    return id === null ? whoText(st.who, t) : dir.name(id);
  };
  const plain = def.steps.filter((x) => x.condition === null).map(name);
  const cond = def.steps.filter((x) => x.condition !== null).map((x) =>
    `${name(x)} when ${condText(x.condition!, t)}`);
  return `Goes to ${plain.join(", then ")}` + (cond.length === 0 ? ""
    : ` (and ${cond.join(", then ")})`) + " on the custom route";
}

function englishWords(d: DemoData): Words {
  const depts = d.people.departments();
  return { say: sayIn("en"),
    money: (f) => formatMoney(fils(BigInt(f)), "en"),
    person: (id) => d.people.person(id)?.name.en ?? id,
    department: (id) => depts.find((x) => x.id === id)?.name.en ?? id };
}

/** The day this round started: the last resend, else the sending. */
function roundStart(a: Ask, marks: readonly AskMark[]): string {
  return marks.filter((m) => m.askId === a.id && m.verdict === "resent")
    .at(-1)?.on ?? a.sentOn;
}

/**
 * Who may act now on a request with a custom route: every unsigned step
 * of the waiting group, and, for a step whose escalation is due, the
 * person it escalated to (signing for that same step).
 */
export function wfWaiting(a: Ask, signed: readonly AskMark[],
  marks: readonly AskMark[], asOf: string = AS_OF): ChainStep[] {
  if (a.wf === undefined) return [];
  const p = progress(a.wf, signed.map((m) => ({ order: m.order,
    on: m.on })), roundStart(a, marks), asOf);
  const byOrder = (o: number) => a.chain.find((c) => c.order === o);
  const out = p.waiting.flatMap((w) => {
    const c = byOrder(w.order);
    return c === undefined ? [] : [c];
  });
  for (const e of p.escalations) {
    const c = byOrder(e.order);
    if (c === undefined || e.toId === null || e.toId === a.employeeId ||
      out.some((x) => x.order === e.order && x.personId === e.toId)) {
      continue;
    }
    out.push({ ...c, personId: e.toId, name: e.toName,
      standIn: `Escalated after ${e.days} days` });
  }
  return out;
}
