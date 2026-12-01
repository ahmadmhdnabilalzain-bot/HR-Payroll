import {
  NC_CHANNELS,
  NC_KINDS,
  type NcChannelId,
} from "@payroll/engine";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { leaveAdvAudit } from "../leaveadv/audit";
import type { LeaveAdvAction } from "../leaveadv/state";
import { settingOf, deliveries } from "./model";
import { replyOutcome } from "./rules";
import type { NcAction } from "./state";

/**
 * The audit line for a step of the notice channels. Who did what, for
 * whom, which connector and which kind. A sign-off reply that the chain
 * takes writes the SAME line as the on-screen step (leave advance
 * audit), with the replying person as its actor. Never a phone number,
 * an amount, a payslip or a password. Called with the state from before.
 */
export function ncAudit(a: NcAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const e = a.event;
  const name = (id: string): string => c.d.employee(id).name.en;
  const person = (id: string): AuditAddition["subject"] =>
    ({ kind: "employee", id, label: name(id), personId: id });
  const chan = (id: NcChannelId): string => NC_CHANNELS[id].name;
  switch (e.kind) {
    case "setting": {
      const was = settingOf(s.noticeChannels.log);
      return make("setup.notice-channels-setting", "setup",
        { kind: "setting", id: "notice-channels",
          label: "Chat and messaging notices" },
        `${who} saved the chat and messaging notices: switch ` +
        `${e.setting.on ? "on" : "off"}` +
        `${was.on === e.setting.on ? "" : " (changed)"}, ${NC_KINDS.length}` +
        " kinds routed. Nothing is sent to anyone.");
    }
    case "optin": return make("people.notice-opt-in-started", "people",
      person(e.employee), `${who} asked to receive notices on ` +
      `${chan(e.channel)} at their own address. It waits for their ` +
      "confirmation.");
    case "confirm": return make("people.notice-opted-in", "people",
      person(e.employee), `${who} confirmed notices on ` +
      `${chan(e.channel)} (consent ${e.version}).`);
    case "optout": return make("people.notice-opted-out", "people",
      person(e.employee), `${who} turned off notices on ` +
      `${chan(e.channel)}.`);
    case "quiet": return make("people.notice-quiet-set", "people",
      person(e.employee), e.window === null
        ? `${who} went back to the company's quiet hours.`
        : `${who} set their own quiet hours for notices.`);
    case "send": return make("people.notice-sent", "people",
      person(e.employee), `${who} queued a ${e.mkind} notice to ` +
      `${name(e.employee)} by ${chan(e.channel)}, ${e.ref}` +
      `${e.subject === null ? "" : ` for leave advance ${e.subject}`}.` +
      (e.held === null ? "" : " It is held by quiet hours.") +
      " Demo connector: nothing was sent to anyone.");
    case "reply": {
      const out = replyOutcome(s, e.employee, e.channel, e.text, e.on);
      if (out.code === null && out.step !== null && out.subject !== null) {
        const act: LeaveAdvAction = out.step === "sign"
          ? { type: "la-sign", id: out.subject, by: e.employee, on: e.on }
          : { type: "la-decline", id: out.subject, by: e.employee,
            on: e.on, reason: "Declined by a reply from a message" };
        return leaveAdvAudit(act, { ...c, who: name(e.employee) });
      }
      return make("people.notice-reply-refused", "people", person(e.employee),
        `${name(e.employee)}'s reply on ${chan(e.channel)} was refused ` +
        `(${out.code ?? "NC_NO_REQUEST"}). The chain did not move.`);
    }
    case "settle": {
      const done = new Set(e.results.map((r) => r.ref));
      const left = deliveries(s.noticeChannels.log)
        .filter((d) => d.state === "held" && !done.has(d.ev.ref)).length;
      return make("people.notice-status-read", "people",
        { kind: "setting", id: "notice-log", label: "Notice delivery log" },
        `${who} read the status of ${e.results.length} notices; ${left} ` +
        "still held by quiet hours.");
    }
  }
}

