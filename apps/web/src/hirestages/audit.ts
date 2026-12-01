import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StagesAction } from "./state";

/**
 * One audit line per accepted change. It names the job and the stage,
 * never a candidate's name, contact detail or score. A refused change
 * writes no line (the reducer returns the same state).
 */
export function stagesAudit(a: StagesAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, d, s } = c;
  if (a.type === "stages-undo") {
    const e = s.stageLog.find((x) => x.id === a.id);
    if (e === undefined) return null;
    return make("people.hirestage-undone", "people", subject(d, e.key),
      `${who} took back a change to a hiring stage set.`);
  }
  // The handler gets the state before the change, so the change is the
  // action's own operation, not the log's last entry.
  const job = subject(d, a.key);
  const title = job.label;
  const line = (code: string, text: string): AuditAddition =>
    make(`people.hirestage-${code}`, "people", job,
      `${who} ${text} for ${title}.`);
  const op = a.op;
  switch (op.k) {
    case "start": return line("started", "started a custom stage set");
    case "add": return line("added", `added the stage ${op.label.en}`);
    case "rename": return line("renamed", `renamed a stage to ` +
      `${op.label.en}`);
    case "owner": return line("owner", `changed who owns or decides a ` +
      "stage");
    case "scorecard": return line("scorecard", "changed a stage's " +
      "scorecard");
    case "move": return line(op.dir < 0 ? "moved-up" : "moved-down",
      `moved the stage ${op.name} ${op.dir < 0 ? "up" : "down"}`);
    case "remove": return line("removed", `removed the stage ${op.name}`);
    case "place": return line("candidate-moved", "moved a candidate " +
      "to a stage");
  }
}

function subject(d: AuditCtx["d"], key: string): {
  kind: string; id: string; label: string } {
  const title = d.hiring.roles().find((r) => r.jobKey === key)?.title ??
    key;
  return { kind: "hiring-stages", id: key, label: title };
}
