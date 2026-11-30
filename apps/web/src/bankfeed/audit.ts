import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { FeedAction } from "./state";

/**
 * The audit line for a feed read: who, which feed, and the counts. Never
 * a reference, an amount, an account or a secret. A failed read is a
 * line too. The wording says plainly that the Demo feed contacts no one.
 */
export function feedAudit(a: FeedAction, c: AuditCtx):
  AuditAddition | null {
  const p = a.pull;
  const subject = { kind: "bank-feed", id: p.feed,
    label: p.feed === "demo" ? "Demo feed" : "Live bank feed" };
  if (p.error !== "") {
    return c.make("pay.bank-feed-failed", "pay", subject,
      `${c.who} tried to read the live bank feed. It is not connected, so ` +
      "nothing was read.");
  }
  return c.make("pay.bank-feed-read", "pay", subject,
    `${c.who} read the Demo feed: ${p.received} lines received, ` +
    `${p.added} new, ${p.duplicates} already held and skipped. ` +
    "Nothing real was contacted; the lines went into the " +
    "reconciliation.");
}
