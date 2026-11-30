import { askRows, mayView } from "../asks/model";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState, Section } from "../demo/state";
import { personFor } from "../demo/time-off";
import { mayOpen } from "../nav/registry";
import { payablesRecords } from "../payables/records";
import { sessionRequests } from "../people/papers/session-requests";
import { salesRecords } from "../sales/records";
import { createT } from "../i18n/t";
import { rowHref, statusText, visibleRows } from "../resign/model";

/**
 * Things made in the demo, for the command palette ("find the request
 * I just sent"): requests and letters, expense claims, tasks given,
 * leave, new employees, time card corrections, staff requests. Each is
 * shown only to people who may see it and links only to a page the
 * role may open. Labels name the kind and the person, never an amount.
 * Nothing exists until someone makes one, so the palette at the start
 * is unchanged.
 */
export interface SessionRecord {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  href: string;
}

const routeOfHref = (href: string): { section: Section; rest: string[] } => {
  const [section = "", ...rest] = href.replace(/^#\//, "").split("/");
  return { section: section as Section, rest };
};

export function sessionRecords(d: DemoData, s: DemoState): SessionRecord[] {
  const me = personFor(d, s.role);
  const office = s.role === "hr" || s.role === "gm";
  const name = (id: string): string => d.people.person(id)?.name.en ?? id;
  const out: SessionRecord[] = [];
  const add = (id: string, label: string, hint: string, words: string,
    href: string): void => {
    if (mayOpen(s.role, routeOfHref(href))) {
      out.push({ id: `record:${id}`, label, hint, href,
        keywords: `${label} ${words} sent made new` });
    }
  };
  for (const a of askRows(s)) {
    if (!mayView(d, s, a) || (s.role === "it" && a.claim !== undefined)) {
      continue;
    }
    add(a.id, `${a.name}, ${name(a.employeeId)}`, a.statusText,
      `request letter claim ${a.type}`, a.claim !== undefined
        || a.type === "access" || a.employeeId === me
        ? hrefOf("me", "ask", a.id)
        : hrefOf("people", "papers", "letters", a.id));
  }
  for (const r of sessionRequests(d, s)) {
    if (!office && r.employeeId !== me) continue;
    add(r.id, `${r.title}, ${name(r.employeeId)}`, "Staff request",
      "request question ticket air change help desk",
      office ? r.href : hrefOf("me", "hr-requests", r.id));
  }
  for (const t of s.tasksMade) {
    if (t.assigneeId !== me && t.assignerId !== me) continue;
    add(t.id, `${t.title}, ${name(t.assigneeId)}`, "Task",
      "task given to do", hrefOf("me", "tasks"));
  }
  for (const r of s.requests) {
    if (r.withdrawn || (r.employeeId !== me && r.checkerId !== me &&
      !office)) continue;
    add(r.id, `Time off, ${name(r.employeeId)}`, "Leave request",
      "leave holiday vacation request", hrefOf("time-off"));
  }
  for (const h of s.newHires) {
    if (h.withdrawn || !office) continue;
    add(h.id, `New employee, ${h.name}`, "Waiting for sign-off",
      "hire joiner new employee", hrefOf("people", "more", "new"));
  }
  for (const f of s.timeFixes) {
    if (f.withdrawn || (f.employeeId !== me && f.checkerId !== me)) continue;
    add(f.id, `Time card correction, ${name(f.employeeId)}`, "Correction",
      "time card correction attendance fix", hrefOf("me", "timecard"));
  }
  // NEEDS NATIVE REVIEW: the Arabic search words (resignation, notice).
  for (const r of visibleRows(d, s)) {
    add(r.id, `Resignation, ${r.name}`, statusText(d, r, createT("en")),
      `resignation resign notice last working day leaver exit ` +
      `${r.reference} استقالة إشعار`, rowHref(r));
  }
  out.push(...payablesRecords(d, s));
  out.push(...salesRecords(d, s));
  return out;
}
