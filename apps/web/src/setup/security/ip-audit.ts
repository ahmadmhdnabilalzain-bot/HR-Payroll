import type { AuditCtx } from "../../kernel/define";
import type { AuditAddition } from "../../demo/audit-state";
import type { SignInNetAction } from "./ip-state";

/**
 * One audit line per change to the sign-in network list. Names who
 * did it and the network's name; never the range itself, and never
 * the words a person typed beyond that name.
 */
export function signInAudit(a: SignInNetAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "sign-in-networks", id: "company",
    label: "Sign-in networks" };
  switch (a.type) {
    case "signin-net-toggle":
      return c.make("access.signin-net-list-draft-switched", "access", subject,
        `${c.who} ${a.enabled ? "switched on" : "switched off"} the ` +
        "sign-in network list in the draft.");
    case "signin-net-add":
      return c.make("access.signin-net-network-added", "access", subject,
        `${c.who} added ${a.label} to the sign-in network list draft.`);
    case "signin-net-remove":
      return c.make("access.signin-net-network-removed", "access", subject,
        `${c.who} took ${a.label} off the sign-in network list draft.`);
    case "signin-net-save":
      return c.make("access.signin-net-list-saved", "access", subject,
        `${c.who} saved the sign-in network list.`);
    case "signin-net-discard":
      return c.make("access.signin-net-list-discarded", "access", subject,
        `${c.who} discarded the changes to the sign-in network list.`);
  }
}
