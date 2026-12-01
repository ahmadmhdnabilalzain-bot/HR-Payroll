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
export function jobBoardAudit(a: JbAction, c: AuditCtx)
  : AuditAddition | null {
  const op = a.op;
  if (op.kind === "undo") {
    const e = c.s.jbLog.find((x) => x.seq === op.of);
    if (e === undefined || e.op.kind === "undo") return null;
    return line(c, e.op.reqKey, e.op.connectorId, "undone",
      "took back the latest step on");
  }
  const verb = { publish: "published to", update: "updated the posting on",
    close: "closed the posting on", cost: "recorded a demo cost for the " +
      "posting on", receive: "received demo applications from" }[op.kind];
  if (op.kind === "receive") {
    const n = arrivalCount(a.on, connectorIndex(op.connectorId),
      receivedBatches(c.s.jbLog, op.reqKey, op.connectorId));
    return line(c, op.reqKey, op.connectorId, "received",
      `received ${n} demo application${n === 1 ? "" : "s"} from`);
  }
  if (op.kind === "publish" || op.kind === "update") {
    if (!op.outcome.ok) {
      return line(c, op.reqKey, op.connectorId, "refused",
        "tried to post to", `refused: ${op.outcome.reason}`);
    }
  }
  return line(c, op.reqKey, op.connectorId, op.kind, verb);
}

function line(c: AuditCtx, reqKey: string, connectorId: string,
  code: string, verb: string, reason?: string): AuditAddition {
  const title = reqViews(c.d, c.s).find((r) => r.key === reqKey)?.title ??
    "a position";
  const board = connectorById(connectorId)?.name.en ?? connectorId;
  const why = reason === undefined ? "" : ` (${reason})`;
  return c.make(`people.jobboard-${code}`, "people",
    { kind: "requisition", id: reqKey, type: "rec-requisition",
      label: `Requisition ${reqKey}, ${title}` },
    `${c.who} ${verb} ${board} for ${title}${why}. The board is a ` +
      "Demo connector: nothing was sent outside the demo.");
}
