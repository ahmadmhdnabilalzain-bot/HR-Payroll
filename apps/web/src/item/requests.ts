import {
  accessRows,
  changeRows,
  ticketRows,
  travelRows,
} from "../people/requests/model";
import type { StatusTone } from "../ui/templates";
import {
  day,
  daysBetween,
  historyOf,
  parties,
  previousOf,
  TYPE_LABEL,
  type HistoryLine,
  type ItemCtx,
  type ItemView,
} from "./model";

/**
 * A request (profile change, travel, help desk ticket, system access)
 * as an item (item1). Its own record page keeps the full thread; the
 * item page adds the owner, the next steps and the audit history.
 */
interface Found {
  personId: string;
  title: string;
  status: string;
  open: boolean;
  raisedOn: string;
  why: string;
  sub: "changes" | "travel" | "helpdesk" | "access";
  it: boolean;
  lines: HistoryLine[];
}

function find(id: string, c: ItemCtx): Found | null {
  const ch = changeRows(c.d, c.s).find((r) => r.id === id);
  if (ch !== undefined) {
    return { personId: ch.employeeId, title: `Change of ${ch.field}`,
      status: ch.status, open: ch.status === "open" ||
        ch.status === "proof", raisedOn: ch.raisedOn, sub: "changes",
      why: `Asked to change ${ch.field}. HR asks to see: ${ch.proof}.`,
      it: false, lines: [] };
  }
  const tr = travelRows(c.d, c.s).find((r) => r.id === id);
  if (tr !== undefined) {
    return { personId: tr.employeeId, title: tr.title, status: tr.status,
      open: tr.status === "open", raisedOn: tr.raisedOn, sub: "travel",
      why: `A trip from ${day(tr.departOn)} to ${day(tr.returnOn)}.`,
      it: false, lines: [] };
  }
  const tk = ticketRows(c.d, c.s).find((r) => r.id === id);
  if (tk !== undefined) {
    return { personId: tk.employeeId, title: tk.subject,
      status: tk.status, open: tk.status !== "solved",
      raisedOn: tk.raisedOn, sub: "helpdesk", it: false,
      why: tk.thread[0]?.text ?? tk.subject,
      lines: tk.thread.map((m) => ({ key: m.id, at: m.on,
        actorId: m.byId, text: m.from === "hr" ? "HR replied"
          : "Message from the person", detail: m.text })) };
  }
  const ac = accessRows(c.d, c.s).find((r) => r.id === id);
  if (ac !== undefined) {
    return { personId: ac.employeeId, title: `Access: ${ac.roleLabel}`,
      status: ac.status, open: ac.status === "open",
      raisedOn: ac.raisedOn, sub: "access", it: true, why: ac.reason,
      lines: [] };
  }
  return null;
}

const WORD: Record<string, [string, StatusTone]> = {
  open: ["Waiting", "warn"], proof: ["Proof asked", "warn"],
  done: ["Record updated", "done"], declined: ["Declined", "neutral"],
  booked: ["Booked", "done"], waiting: ["Waiting for the person", "warn"],
  solved: ["Solved", "done"], granted: ["Given", "done"],
};

export function request(id: string, c: ItemCtx): ItemView | null {
  const f = find(id, c);
  if (f === null) return null;
  const asOf = c.d.payCalendar().asOf;
  const name = c.d.employee(f.personId).name.en;
  const kind = f.it ? "it-access" : "request";
  const [word, tone] = WORD[f.status] ?? ["Open", "neutral"];
  const href = c.s.role === "hr" || c.s.role === "gm"
    ? `#/people/requests/${f.sub}/${id}` : null;
  return { type: "request", id, kind, typeLabel: TYPE_LABEL.request,
    title: `${f.title}: ${name}`, summary: `${name} asked on ` +
      `${day(f.raisedOn)}.`, status: { word, tone }, open: f.open,
    severity: null, since: f.raisedOn, sinceWhat: `Asked on ` +
      `${day(f.raisedOn)}`, days: daysBetween(f.raisedOn, asOf),
    personId: f.personId, why: f.why,
    fix: f.open ? ["Answer it on its record: reply, ask for proof, " +
      "or decide."] : ["Settled."], actions: [],
    ...parties(kind, c, f.personId, null),
    history: [...f.lines, ...historyOf("request", id, c)]
      .sort((a, b) => a.at.localeCompare(b.at)),
    previous: previousOf(f.personId, "request", id, c),
    solvedBefore: null,
    context: href === null ? null : { label: "Open the request", href },
    amount: null };
}
