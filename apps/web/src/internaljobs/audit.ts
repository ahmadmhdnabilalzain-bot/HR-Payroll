import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { reqViews } from "../recruiting/reqs";
import { settingNow } from "./log";
import type { InternalAction, InternalSetting } from "./state";

/**
 * One trail line per step. A candidate is named by reference, never by
 * name or contact: the trail is read by roles that see no candidate.
 * Settings are named by their label and value.
 */
const LABEL: Record<InternalSetting, string> = {
  windowDays: "internal window", tellManager: "manager notices",
};

const valueText = (key: InternalSetting, v: number): string =>
  key === "windowDays" ? `${v} days` : v === 1 ? "on" : "off";

export function internalAudit(a: InternalAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, s, d } = c;
  const r = a.request;
  if (r.kind === "interest") {
    const title = reqViews(d, s).find((x) => x.key === r.reqKey)?.title ??
      "a role";
    const id = `rcand-${s.nextRec}`;
    return make("people.internal-interest", "people",
      { kind: "candidate", id, type: "rec-candidate",
        label: `Candidate ${id}, ${title}` },
      `${who} expressed interest in ${title}; ${id} was added to the ` +
      "pipeline, source Internal.");
  }
  const set = { kind: "internal-settings", id: "internal",
    label: "Internal job board settings" };
  if (r.kind === "setting") {
    const before = settingNow(s, r.key);
    return make("setup.internal-setting", "setup", set,
      `${who} changed the ${LABEL[r.key]} from ${valueText(r.key, before)} ` +
      `to ${valueText(r.key, r.value)}.`);
  }
  const e = s.internalLog.find((x) => x.seq === r.of);
  if (e === undefined || e.op.kind !== "setting") return null;
  return make("setup.internal-undone", "setup", set,
    `${who} took back a change to the ${LABEL[e.op.key]}.`);
}
