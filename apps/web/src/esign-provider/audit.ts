import { envelopeIdFor, demoProvider, type FallbackReason } from
  "@payroll/engine";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { envelopeOf, stateOf, readsOf } from "./model";
import { planSend, type EpAction } from "./state";

/**
 * The audit line for a step of the signature providers. Who did what,
 * for which document, with the route and the envelope. Never the text
 * of a document, a signer's details beyond the name, or a signed file's
 * content. Called with the state from before the action.
 */
const REASON: Record<FallbackReason, string> = {
  chosen: "the built-in way was chosen",
  "switched-off": "signature providers are switched off",
  unavailable: "the connector does not answer",
  "send-failed": "the provider refused the send",
};

export function epAudit(a: EpAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const e = a.event;
  if (e.kind === "setting") {
    return make("setup.esign-provider-setting", "setup",
      { kind: "setting", id: "esign-provider",
        label: "Signature providers" },
      `${who} switched signature providers ${e.enabled ? "on" : "off"}. ` +
      "Built-in signing stays the default and the fallback.");
  }
  if (e.kind === "send") {
    const p = planSend(s.epLog, s.nextEp, e);
    const subject = { kind: "document", id: e.docId, label: e.title };
    if (p.route === "provider") {
      const id = p.envelope?.envelopeId ?? envelopeIdFor(s.nextEp);
      return make("people.esign-provider-sent", "people", subject,
        `${who} sent "${e.title}" to the Demo signature provider, ` +
        `envelope ${id}. Demo connector: nothing reached any service.`);
    }
    const why = p.reason === "" ? "" : REASON[p.reason];
    const code = p.sendCode === "" ? "" : ` (${p.sendCode})`;
    return make("people.esign-provider-built-in", "people", subject,
      `${who} kept "${e.title}" for built-in signing: ${why}${code}.`);
  }
  const env = envelopeOf(s.epLog, e.envelopeId);
  if (env === null) return null;
  const st = demoProvider().status(env, readsOf(s.epLog, e.envelopeId) + 1);
  const was = stateOf(s.epLog, e.envelopeId);
  return make("people.esign-provider-status-read", "people",
    { kind: "document", id: env.documentId, label: env.title },
    `${who} checked envelope ${e.envelopeId}: ${was} to ${st.state}.`);
}
