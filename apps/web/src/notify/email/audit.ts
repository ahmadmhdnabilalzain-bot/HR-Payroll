import type { AuditAddition } from "../../demo/audit-state";
import type { NotifyEmailAction } from "./state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * One trail line per action. Addresses and message text are never
 * copied in; the line names the action and a count.
 */
export function notifyEmailAudit(a: NotifyEmailAction, make: Make,
  who: string): AuditAddition {
  const sub = (label: string): AuditAddition["subject"] => ({
    kind: "notify-email", id: "notify-email", label });
  switch (a.type) {
    case "notify-email-setting":
      return make("setup.notify-email-setting", "setup",
        sub("E-mail notifications"), a.change.t === "enabled"
          ? `${who} switched e-mail notifications ${a.change.on ? "on"
            : "off"}.`
          : `${who} switched the ${a.change.kind} notice ${a.change.on
            ? "on" : "off"}.`);
    case "notify-email-pref": {
      const subject = { kind: "notify-email", id: a.employeeId,
        label: "E-mail preferences", personId: a.employeeId };
      const c = a.change;
      if (c.t === "digest") {
        return make("setup.notify-email-digest", "setup", subject,
          `${who} set the notice digest to ${c.digest}.`);
      }
      if (c.t === "unsubscribe") {
        return make("setup.notify-email-unsubscribe", "setup", subject,
          `${who} unsubscribed from the ${c.kind} notice by e-mail.`);
      }
      if (c.t === "inApp") {
        return make("setup.notify-email-channel", "setup", subject,
          `${who} set the in-app list for the ${c.kind} notice ${c.on
            ? "on" : "off"}.`);
      }
      return make("setup.notify-email-pref", "setup", subject,
        `${who} changed an e-mail preference (${c.t}).`);
    }
    case "notify-email-test":
      return make("setup.notify-email-test", "setup",
        sub("E-mail notifications"),
        `${who} sent a test to the Demo mailbox.`);
    case "notify-email-batch":
      return make("setup.notify-email-batch", "setup",
        sub("E-mail notifications"),
        `${who} queued ${a.items.length} e-mail notice${a.items.length ===
          1 ? "" : "s"} for the Demo mailbox.`);
    case "notify-email-settle":
      return make("setup.notify-email-settle", "setup",
        sub("E-mail notifications"),
        `${who} released the held mail for ${a.day} ${a.at}.`);
  }
}
