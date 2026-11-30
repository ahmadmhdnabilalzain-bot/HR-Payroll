import { NOTICE_KINDS, messageReference } from "@payroll/engine";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { queuedOf, settingOf } from "./model";
import type { MsgAction } from "./state";

/**
 * The audit line for a step of the messaging channel. Who did what,
 * for whom, which kind and which delivery reference. Never a phone
 * number, a payslip, an amount or a password: the trail is read by
 * roles that may not see pay. Called with the state from before.
 */
export function msgAudit(a: MsgAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const e = a.event;
  const person = (id: string): AuditAddition["subject"] =>
    ({ kind: "employee", id, label: c.d.employee(id).name.en,
      personId: id });
  const name = (id: string): string => c.d.employee(id).name.en;
  switch (e.kind) {
    case "setting": {
      const was = settingOf(s.msgLog);
      const on = NOTICE_KINDS.filter((k) => e.setting.notices[k] === true);
      return make("setup.messaging-setting", "setup",
        { kind: "setting", id: "messaging", label: "Messaging channel" },
        `${who} saved the messaging channel: ${e.setting.id === "demo"
          ? "Demo channel" : "messaging app (not connected)"}, ` +
          `${on.length} of ${NOTICE_KINDS.length} notice types on` +
          `${was.id === e.setting.id ? "" : ", channel changed"}. ` +
          "Nothing is sent to anyone.");
    }
    case "optin": return make("people.messaging-opt-in-started", "people",
      person(e.employee), `${who} asked to receive notices on their own ` +
        "phone. It waits for their confirmation.");
    case "confirm": return make("people.messaging-opted-in", "people",
      person(e.employee), `${who} confirmed and turned on notices on ` +
        `their own phone (consent ${e.version}).`);
    case "optout": return make("people.messaging-opted-out", "people",
      person(e.employee), `${who} turned off notices on their own phone.`);
    case "send": return make("people.messaging-sent", "people",
      person(e.employee), `${who} ${e.asked ? "asked for" : "sent"} a ` +
        `${e.mkind} message to ${name(e.employee)}, delivery ` +
        `${messageReference(s.nextMsg)}. Demo channel: nothing was ` +
        "sent to anyone.");
    case "settle": return make("people.messaging-status-read", "people",
      { kind: "setting", id: "messaging-log", label: "Delivery log" },
      `${who} read the status of ${queuedOf(s.msgLog).length} queued ` +
        "deliveries.");
  }
}
