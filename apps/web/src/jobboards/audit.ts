import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { reqViews } from "../recruiting/reqs";
import { arrivalCount, connectorById, connectorIndex } from "./connectors";
import { receivedBatches } from "./log";
import type { JbAction } from "./state";

/**
 * One trail line per step. It names the position and the Demo connector,
 * never an applicant's name or contact detail. A step the rules turn
 * away changes nothing and leaves no line; a board refusing a posting is
 * a recorded step and does.
 */
export function jobBoardAudit(a: JbAction, c: AuditCtx,
  titleOf: (reqKey: string) => string = (k) => reqTitle(c, k))
  : AuditAddition | null {
  const op = a.op;
  if (op.kind === "undo") {
    const e = c.s.jbLog.find((x) => x.seq === op.of);
    if (e === undefined || e.op.kind === "undo") return null;
    return step(c, e.op.reqKey, e.op.connectorId, "undone",
      "took back the latest step on", titleOf);
  }
  if (op.kind === "receive") {
    const n = arrivalCount(a.on, connectorIndex(op.connectorId),
      receivedBatches(c.s.jbLog, op.reqKey, op.connectorId));
    return step(c, op.reqKey, op.connectorId, "received",
      `received ${n} demo application${n === 1 ? "" : "s"} from`, titleOf);
  }
  if ((op.kind === "publish" || op.kind === "update") && !op.outcome.ok) {
    return step(c, op.reqKey, op.connectorId, "refused",
      "tried to post to", titleOf, ` (refused: ${op.outcome.reason})`);
  }
  return step(c, op.reqKey, op.connectorId, op.kind, verbOf(op.kind),
    titleOf);
}

const verbOf = (kind: "publish" | "update" | "close" | "cost"): string =>
  kind === "publish" ? "published to" : kind === "update"
    ? "updated the posting on" : kind === "close"
      ? "closed the posting on" : "recorded a demo cost for the posting on";

function reqTitle(c: AuditCtx, reqKey: string): string {
  return reqViews(c.d, c.s).find((r) => r.key === reqKey)?.title ??
    "a position";
}

function step(c: AuditCtx, reqKey: string, connectorId: string,
  code: string, verb: string, titleOf: (k: string) => string,
  tail = ""): AuditAddition {
  const title = titleOf(reqKey);
  const board = connectorById(connectorId)?.name.en ?? connectorId;
  return c.make(`people.jobboard-${code}`, "people",
    { kind: "requisition", id: reqKey, type: "rec-requisition",
      label: `Requisition ${reqKey}, ${title}` },
    `${c.who} ${verb} ${board} for ${title}${tail}. The board is a ` +
      "Demo connector: nothing was sent outside the demo.");
}
