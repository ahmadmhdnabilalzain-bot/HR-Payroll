import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { reqViews } from "../recruiting/reqs";
import { boardById } from "./boards";
import { SOURCE, type PostAction } from "./state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The trail line for a posting step. A candidate or an alumnus is named
 * by reference, never by name or contact (the trail is read by roles
 * that see no candidate data). An application from the career page has
 * no signed-in person, so its line names the page, not a user.
 */
export function postAudit(a: PostAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition {
  const op = a.op;
  const title = reqViews(d, s).find((r) => r.key === op.reqKey)?.title ??
    "a role";
  const req: AuditAddition["subject"] = { kind: "requisition",
    id: op.reqKey, type: "rec-requisition",
    label: `Requisition ${op.reqKey}, ${title}` };
  const m = (action: string, sub: AuditAddition["subject"],
    text: string): AuditAddition => make(`people.${action}`, "people", sub,
    text);
  switch (op.kind) {
    case "post": {
      const board = boardById(op.boardId)?.name.en ?? op.boardId;
      if (!op.outcome.ok) return m("posting-failed", req, `${who} tried ` +
        `to ${op.repost ? "repost" : "post"} ${title} to the ${board}: ` +
        `not posted (${op.outcome.reason}).`);
      return m(op.repost ? "posting-reposted" : "posting-posted", req,
        `${who} ${op.repost ? "reposted" : "posted"} ${title} to the ` +
        `${board}. The board is simulated: nothing was sent outside.`);
    }
    case "close": return m("posting-closed", req, `${who} closed the ` +
      `posting of ${title} on the ${boardById(op.boardId)?.name.en ??
        op.boardId}.`);
    case "invite": return m("invited-to-apply", req, `${who} recorded an ` +
      `invitation to apply for ${title} to ${op.source === "pool"
        ? "talent pool candidate" : "alumnus"} ${op.personId}. The app ` +
      "sent nothing: HR makes the call or sends the message.");
    case "apply": {
      const id = `rcand-${s.nextRec}`;
      return m("candidate-applied", { kind: "candidate", id,
        type: "rec-candidate", label: `Candidate ${id}, ${title}` },
      `A candidate applied from the career page for ${title}; ${id} was ` +
      `added to the pipeline, source ${SOURCE}.`);
    }
  }
}
