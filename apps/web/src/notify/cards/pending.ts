import { waitingRows } from "../../home/waiting";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { itemHref } from "../../item/href";
import { addDaysIso, KIND_LABEL, scrub, type CardKind,
  type PendingDecision } from "./cards";

const OF: Record<string, CardKind> = { leave: "leave", expense: "expense",
  "pay-run": "pay-run" };

/** A decision's page, as a hash path. */
const pathOf = (href: string): string =>
  href.startsWith("#") ? href : `#/${href.replace(/^\/?#?\/?/, "")}`;

/** What waits for the viewer, as cards need it: kind, requester, short
 * title and due day. No amount and no pay ever enters. A kind with no
 * card (overtime, access) is left out. */
export function pendingDecisions(d: DemoData, s: DemoState):
  PendingDecision[] {
  const rows = waitingRows(d, s);
  const out: PendingDecision[] = [];
  for (const a of rows.approvals) {
    const kind = OF[a.kind];
    if (kind === undefined) continue;
    const who = d.employee(a.employeeId ?? a.makerId).name;
    out.push({ id: a.id, kind, requester: { en: who.en, ar: who.ar },
      title: { en: scrub(a.title.en), ar: scrub(a.title.ar) },
      due: addDaysIso(a.requestedOn, 3),
      path: itemHref("decision", a.id) });
  }
  for (const t of rows.tasks) {
    out.push({ id: t.id, kind: "hiring",
      requester: KIND_LABEL.hiring,
      title: { en: scrub(t.title), ar: scrub(t.title) },
      due: d.people.asOf, path: pathOf(t.href) });
  }
  return out;
}
