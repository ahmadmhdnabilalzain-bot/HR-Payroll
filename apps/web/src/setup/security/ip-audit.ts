import type { AuditCtx } from "../../kernel/define";
import type { AuditAddition } from "../../demo/audit-state";
import type { IpAction } from "./ip-state";

/**
 * One audit line per change to the sign-in network list. Names who
 * did it and the network's name; never the range itself, and never
 * the words a person typed beyond that name.
 */
export function ipAudit(a: IpAction, c: AuditCtx): AuditAddition | null {
  const subject = { kind: "sign-in-networks", id: "company",
    label: "Sign-in networks" };
  switch (a.type) {
    case "ip-toggle":
      return c.make("access.ip-list-draft-switched", "access", subject,
        `${c.who} ${a.enabled ? "switched on" : "switched off"} the ` +
        "sign-in network list in the draft.");
    case "ip-add":
      return c.make("access.ip-network-added", "access", subject,
        `${c.who} added ${a.label} to the sign-in network list draft.`);
    case "ip-remove":
      return c.make("access.ip-network-removed", "access", subject,
        `${c.who} took ${a.label} off the sign-in network list draft.`);
    case "ip-save":
      return c.make("access.ip-list-saved", "access", subject,
        `${c.who} saved the sign-in network list.`);
    case "ip-discard":
      return c.make("access.ip-list-discarded", "access", subject,
        `${c.who} discarded the changes to the sign-in network list.`);
  }
}
