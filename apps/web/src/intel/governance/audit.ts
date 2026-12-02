import type { AuditAddition } from "../../demo/audit-state";
import {
  BINDER_REASONS,
  FRAUD_OUTCOMES,
  fraudSettings,
  LAW_SOURCES,
  policyLibrary,
  SITES,
  settingOf,
  STEP_KIND_WORD,
} from "../../demo/data/governance";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { findingItemId, stepItemId } from "./ids";
import { requestIdOf, type GovAction, type GovEvent } from "./log";
import { storedSettings } from "./model";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit trail line for a governance step. The trail reaches IT and
 * every item history, so a line carries the action and a record code,
 * never a person's name, an account, a basis or an amount. The person a
 * check or a case is about is not named and `personId` is left unset.
 * An undo is its own line (the trail is append only).
 */
export function govAudit(a: GovAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  if (a.type === "gov-unlog") {
    const e = s.govLog.find((x) => x.seq === a.seq);
    return e === undefined ? null : make("people.governance-step-undone",
      "people", subjectOf(e, s, d), `${who} took back a governance step ` +
      `(${WORD[e.kind]}).`);
  }
  const e = { ...a.event, seq: s.nextGov } as GovEvent;
  const sub = subjectOf(e, s, d);
  switch (e.kind) {
    case "fraud-resolve": {
      const out = FRAUD_OUTCOMES.find((o) => o.id === e.outcome)?.label;
      return make("people.payroll-check-settled", "people", sub,
        `${who} settled a payroll check: ${out ?? e.outcome}.`);
    }
    case "step-raise": return make("pay.step-up-raised", "pay", sub,
      `${who} asked for a step-up approval: ${STEP_KIND_WORD[e.draft.kind]
        .toLowerCase()}${e.draft.channel === "in-app" ? ""
        : ", with the instruction coming from outside the app"}.`);
    case "step-decide": return make(e.verdict === "approve"
      ? "pay.step-up-signed-off" : "pay.step-up-declined", "pay", sub,
    `${who} ${e.verdict === "approve" ? "signed off" : "declined"} a ` +
      "step-up request." + (e.verdict === "decline" ? GIVEN : ""));
    case "step-confirm": return make("pay.step-up-confirmed", "pay", sub,
      `${who} confirmed a step-up request on a second device (demo ` +
      "code).");
    case "dispatch": return make("people.site-dispatch", "people", sub,
      `${who} dispatched a worker to ${sub.label}${e.acknowledged
        ? " with a warning acknowledged" : ""}.`);
    case "binder-open": {
      const r = BINDER_REASONS.find((x) => x.id === e.reasonId)?.label;
      return make("people.binder-opened", "people", sub,
        `${who} opened a case binder. Reason: ${r ?? e.reasonId}.`);
    }
    case "binder-compile": return make("people.binder-compiled",
      "people", sub, `${who} compiled a case binder (${e.code}).`);
    case "binder-download": return make("people.binder-downloaded",
      "people", sub, `${who} downloaded a case binder (${e.code}).`);
    case "route-apply": return make("people.route-applied", "people", sub,
      `${who} applied a reroute on a sample sign-off: ${e.rule}`);
    case "route-confirm": return make("people.route-proposal-confirmed",
      "people", sub, `${who} confirmed a routing proposal.`);
    case "setting": return make("setup.governance-setting", "setup", sub,
      `${who} changed a governance setting: ${settingOf(e.key)?.label ??
        e.key}.`);
    case "law-check": return make("setup.law-source-checked", "setup", sub,
      `${who} checked a law source by hand: ${sub.label}.`);
    case "law-draft": return make("setup.law-draft-saved", "setup", sub,
      `${who} drafted a suggested change to ${sub.label}.`);
    case "law-signoff": return make(e.verdict === "approve"
      ? "setup.law-draft-signed-off" : "setup.law-draft-declined", "setup",
    sub, `${who} ${e.verdict === "approve" ? "signed off" : "declined"} ` +
      `a suggested change to ${sub.label}.` +
      (e.verdict === "decline" ? GIVEN : ""));
  }
}

/** A decline's line says a reason was given, never what it said. */
const GIVEN = " A reason was given.";

const WORD: Record<GovEvent["kind"], string> = {
  "fraud-resolve": "payroll check", "step-raise": "step-up request",
  "step-decide": "step-up decision", "step-confirm": "step-up confirmation",
  dispatch: "dispatch", "binder-open": "case binder",
  "binder-compile": "case binder", "binder-download": "case binder",
  "route-apply": "reroute", "route-confirm": "routing proposal",
  setting: "setting", "law-check": "law source check",
  "law-draft": "suggested change", "law-signoff": "sign-off" };

/** What a step is about, without naming anyone. */
function subjectOf(e: GovEvent, s: DemoState, d: DemoData)
  : AuditAddition["subject"] {
  switch (e.kind) {
    case "fraud-resolve": {
      const f = d.governance.findings(fraudSettings(storedSettings(s)))
        .find((x) => x.id === e.findingId);
      return { kind: "gov-finding", id: findingItemId(e.findingId),
        type: "gov", label: `Payroll check ${f?.ref ?? ""}`.trim() };
    }
    case "step-raise": return { kind: "gov-step", type: "gov",
      id: stepItemId(requestIdOf(e.seq)), label: "Step-up request" };
    case "step-decide":
    case "step-confirm": return { kind: "gov-step", type: "gov",
      id: stepItemId(e.requestId), label: "Step-up request" };
    case "dispatch": return { kind: "site", id: e.siteId, label:
      SITES.find((x) => x.id === e.siteId)?.name ?? "a site" };
    case "binder-open":
    case "binder-compile":
    case "binder-download": return { kind: "binder", id: `binder-${
      String(e.seq)}`, label: "Case binder" };
    case "route-apply":
    case "route-confirm": return { kind: "routing", id: e.stepId,
      label: "Sign-off routing" };
    case "setting": return { kind: "setting", id: e.key,
      label: "Governance settings" };
    case "law-check": return { kind: "law-source", id: e.sourceId, label:
      LAW_SOURCES.find((x) => x.id === e.sourceId)?.title ?? "A source" };
    case "law-draft": return { kind: "law-draft", id: `draft-${
      String(e.seq)}`, label: policyLibrary().find((p) => p.id ===
      e.note.policyId)?.title ?? "a policy" };
    case "law-signoff": {
      const dr = s.govLog.find((x) => x.seq === e.draftSeq);
      const title = dr?.kind === "law-draft" ? policyLibrary().find((p) =>
        p.id === dr.note.policyId)?.title : undefined;
      return { kind: "law-draft", id: `draft-${String(e.draftSeq)}`,
        label: title ?? "a policy" };
    }
  }
}
