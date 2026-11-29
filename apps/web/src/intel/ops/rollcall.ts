import type { OpsEvent } from "../../demo/intel-ops-state";
import type { PdfDoc } from "../../pdf/types";
import type { Ctx } from "./source";

/**
 * Emergency roll-call (spec idea 8). HR starts it for a site or the
 * whole company; each person in the group answers "Safe" or "Need help"
 * for themselves. There is NO location tracking: people report
 * themselves (register L13). The live view is a list in three groups.
 * Someone with no answer can be escalated to their manager, then HR.
 * Push, WhatsApp and SMS are connector seams: not connected here.
 */
export type Answer = "safe" | "help";

export interface Member {
  employeeId: string;
  answer: Answer | null;
  answeredOn: string | null;
  /** Who it was escalated to, in order. */
  escalated: string[];
}

export interface RollCall {
  id: string;
  siteId: string;
  siteName: string;
  startedBy: string;
  startedOn: string;
  members: Member[];
  closed: boolean;
  needHelp: Member[];
  safe: Member[];
  notYet: Member[];
}

type Ev<K extends OpsEvent["kind"]> = Extract<OpsEvent, { kind: K }>;

export const ALL_SITES = "all";

export const siteName = (c: Ctx, id: string): string => id === ALL_SITES
  ? "Everyone" : c.d.intelOps.sites.find((x) => x.id === id)?.name ?? id;

/** Who is in a group today: people not left, at that site. */
export function membersOf(c: Ctx, siteId: string): string[] {
  const name = siteName(c, siteId);
  return c.staff.filter((p) => siteId === ALL_SITES || p.branch.en === name)
    .map((p) => p.id);
}

export function rollCalls(c: Ctx): RollCall[] {
  const log = c.s.ops.log;
  return log.filter((e): e is Ev<"rc-start"> => e.kind === "rc-start")
    .map((st) => {
      const answers = new Map<string, Ev<"rc-answer">>();
      const esc = new Map<string, string[]>();
      let closed = false;
      for (const e of log) {
        if (e.kind === "rc-answer" && e.rcId === st.rcId) {
          answers.set(e.employeeId, e);
        } else if (e.kind === "rc-escalate" && e.rcId === st.rcId) {
          esc.set(e.employeeId, [...(esc.get(e.employeeId) ?? []), e.toId]);
        } else if (e.kind === "rc-close" && e.rcId === st.rcId) {
          closed = true;
        }
      }
      const members: Member[] = st.members.map((id) => ({
        employeeId: id, answer: answers.get(id)?.answer ?? null,
        answeredOn: answers.get(id)?.on ?? null,
        escalated: esc.get(id) ?? [] }));
      return { id: st.rcId, siteId: st.siteId,
        siteName: siteName(c, st.siteId), startedBy: st.by,
        startedOn: st.on, members, closed,
        needHelp: members.filter((m) => m.answer === "help"),
        safe: members.filter((m) => m.answer === "safe"),
        notYet: members.filter((m) => m.answer === null) };
    }).sort((a, b) => b.id.localeCompare(a.id));
}

/** The next person to tell: the manager, then HR (never the same). */
export function nextEscalation(c: Ctx, m: Member): string | null {
  const boss = c.person(m.employeeId)?.approverId ?? null;
  const hr = c.d.people.personas().hrId;
  const order = [boss, hr].filter((x): x is string => x !== null &&
    x !== m.employeeId);
  return order.find((x) => !m.escalated.includes(x)) ?? null;
}

/** Roll-calls still open that this person is in and has not answered. */
export function waitingFor(c: Ctx, id: string): RollCall[] {
  return rollCalls(c).filter((r) => !r.closed && r.members.some((m) =>
    m.employeeId === id && m.answer === null));
}

/** What a viewer may see of a roll-call's list: all, or their team. */
export function visibleMembers(c: Ctx, r: RollCall, list: readonly Member[])
  : Member[] {
  const v = c.viewer;
  if (v.role === "hr" || v.role === "gm") return [...list];
  if (v.role === "manager") return list.filter((m) =>
    v.reports.has(m.employeeId) || m.employeeId === v.me);
  return list.filter((m) => m.employeeId === v.me);
}

/**
 * Simulated responders for a test or a drill: the first `n` people with
 * no answer, in staff-number order; every fifth one answers "Need help".
 * No timer and no randomness: the same click gives the same list.
 */
export function simulate(r: RollCall, n: number)
  : { employeeId: string; answer: Answer }[] {
  return [...r.notYet].sort((a, b) =>
    a.employeeId.localeCompare(b.employeeId)).slice(0, n).map((m, i) => ({
    employeeId: m.employeeId, answer: (i + 1) % 5 === 0 ? "help" : "safe" }));
}

/** The closure report: counts, then every name with the answer. */
export function closureDoc(c: Ctx, r: RollCall): PdfDoc {
  const word = (m: Member): string => m.answer === "help" ? "Need help"
    : m.answer === "safe" ? "Safe" : "No answer";
  const rows = [...r.needHelp, ...r.notYet, ...r.safe].map((m) => [
    c.name(m.employeeId), word(m), m.answeredOn ?? "",
    m.escalated.map(c.name).join(", ")]);
  return { kind: "report", title: "Emergency roll-call report",
    subtitle: r.siteName,
    meta: [["Started by", c.name(r.startedBy)], ["Date", r.startedOn],
      ["People in the group", r.members.length], ["Safe", r.safe.length],
      ["Need help", r.needHelp.length], ["No answer", r.notYet.length],
      ["Status", r.closed ? "Closed" : "Open"]],
    sections: [
      { heading: "Everyone", table: { columns: ["Name", "Answer",
        "Answered on", "Escalated to"], rows } },
      { heading: "How this was made", paragraphs: ["Each person answered " +
        "for themselves in the app. No location was read. A person with " +
        "no answer was escalated to their manager, then HR."] }] };
}
