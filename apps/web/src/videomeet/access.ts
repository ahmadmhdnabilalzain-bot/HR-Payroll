import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { rightsFor } from "../recruiting/access";
import { candViews, type IntView } from "../recruiting/log";
import { reqViews } from "../recruiting/reqs";

/**
 * Who sees one interview's video link and reminders, and who changes
 * them (pure). HR sees and edits. The General manager sees. A hiring
 * manager sees the interviews of their own requisitions, and a panel
 * member the interviews they sit on. Employees and IT see nothing.
 */
export interface LinkRights { see: boolean; edit: boolean }

const NONE: LinkRights = { see: false, edit: false };

export function linkRights(d: DemoData, s: DemoState, iv: IntView)
  : LinkRights {
  const cand = candViews(d, s).find((c) => c.id === iv.candidateId);
  if (cand === undefined || !rightsFor(d, s, cand).open) return NONE;
  if (s.role === "hr") return { see: true, edit: true };
  if (s.role === "gm") return { see: true, edit: false };
  const me = personFor(d, s.role);
  const req = reqViews(d, s).find((x) => x.key === cand.requisitionId);
  const hm = req !== undefined && (req.hiringManagerId === me ||
    req.request.raisedById === me);
  return { see: iv.panelIds.includes(me) || hm, edit: false };
}
