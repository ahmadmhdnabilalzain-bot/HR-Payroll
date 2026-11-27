import type { Approval, DemoData } from "./data/types";
import type { ReqStep } from "./requests-state";
import type { DemoState, Verdict } from "./state";

/**
 * "Request access or a role change": who signs, in order. Fixed for
 * now: the person's line manager, then HR, then IT (who sets the role
 * up). SEAM: once the who-signs table lands (Setup, letters work),
 * pass its stages for "access" as `stages`; nothing else changes.
 */
export type SignStage = "line-manager" | "hr" | "it";

export const ACCESS_STAGES: readonly SignStage[] =
  ["line-manager", "hr", "it"];

export const STAGE_WORD: Record<SignStage, string> = {
  "line-manager": "Line manager", hr: "HR", it: "IT" };

export interface Signer { stage: SignStage; personId: string }

export function accessSigners(d: DemoData, employeeId: string,
  stages: readonly SignStage[] = ACCESS_STAGES): Signer[] {
  const p = d.people.personas();
  const line = d.people.person(employeeId)?.approverId ?? p.hrId;
  const of = (x: SignStage): string =>
    x === "line-manager" ? line : x === "hr" ? p.hrId : p.itId;
  return stages.map((stage) => ({ stage, personId: of(stage) }));
}

export type ChainStatus = "waiting" | "granted" | "declined";

export interface Chain {
  signers: Signer[];
  /** Steps taken, in order: "signed" or "declined", by a person. */
  steps: ReqStep[];
  status: ChainStatus;
  /** Who signs next (null once granted or declined). */
  next: Signer | null;
}

export function chainOf(d: DemoData, s: Pick<DemoState, "reqChain">,
  id: string, employeeId: string): Chain {
  const signers = accessSigners(d, employeeId);
  const steps = s.reqChain[id] ?? [];
  const declined = steps.some((x) => x.status === "declined");
  const done = !declined && steps.length >= signers.length;
  const status: ChainStatus = declined ? "declined"
    : done ? "granted" : "waiting";
  return { signers, steps, status,
    next: status === "waiting" ? signers[steps.length] ?? null : null };
}

/** The access requests made in the demo, each with its chain. */
export function accessChains(d: DemoData, s: DemoState):
  { id: string; employeeId: string; roleLabel: string; raisedOn: string;
    chain: Chain }[] {
  return s.reqMade.filter((m) => m.kind === "access").map((m) => ({
    id: m.id, employeeId: m.employeeId, raisedOn: m.raisedOn,
    roleLabel: d.requests.requestableRoles.find((x) =>
      x.id === m.values["role"])?.label ?? "a role",
    chain: chainOf(d, s, m.id, m.employeeId) }));
}

/** Each chain still waiting, as one approval for its next signer: so
 * it shows wherever decisions are listed and counted (approvals.ts). */
export function accessApprovals(d: DemoData, s: DemoState): Approval[] {
  return accessChains(d, s).flatMap((r) => {
    const n = r.chain.next;
    if (n === null) return [];
    const at = r.chain.steps.length + 1;
    const of = r.chain.signers.length;
    const en = `${r.roleLabel}: ${STAGE_WORD[n.stage]} signs ` +
      `(step ${String(at)} of ${String(of)})`;
    return [{ id: r.id, kind: "access", employeeId: r.employeeId,
      title: { en, ar: en }, requestedOn: r.raisedOn, amountFils: null,
      makerId: r.employeeId, checkerId: n.personId }];
  });
}

/** A chained request's verdict once closed (undefined while open). */
export function accessVerdict(d: DemoData, s: DemoState, id: string):
  Verdict | undefined {
  const r = accessChains(d, s).find((x) => x.id === id);
  if (r === undefined) return undefined;
  return r.chain.status === "granted" ? "approve"
    : r.chain.status === "declined" ? "decline" : undefined;
}
