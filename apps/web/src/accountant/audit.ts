import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { AcctAction } from "./state";

/**
 * One audit line for every step of the accountant workspace, including
 * each undo (the trail only grows). The trail is read by the IT manager,
 * so a line holds who did what and the kind and reference of the item,
 * never an amount, a comment's words or a person's pay. Called with the
 * state from before the action.
 */
export function acctAudit(a: AcctAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const ws = { kind: "accountant", id: "workspace",
    label: "Accountant workspace" };
  const item = (id: string): AuditAddition["subject"] => {
    const x = s.acctShares.find((h) => h.id === id);
    return { kind: "accountant", id, label: x === undefined
      ? "Shared item" : `Shared ${x.kind} ${x.ref}` };
  };
  const set = (code: string, sub: AuditAddition["subject"], text: string) =>
    make(`setup.accountant-${code}`, "setup", sub, text);
  switch (a.type) {
    case "acct-grant": return set("access-given", ws,
      `${who} gave an outside accountant read-only access until ` +
      `${a.grant.toIso}, with comments on shared items.`);
    case "acct-ungrant": return set("access-undone", ws,
      `${who} took back the accountant access just given.`);
    case "acct-extend": return set("extended", ws,
      `${who} extended the accountant's window to ${a.toIso}.`);
    case "acct-extend-undo": return set("extend-undone", ws,
      `${who} took back an extension; the window ends ${a.toIso}.`);
    case "acct-revoke": return set("revoked", ws,
      `${who} ended the accountant's access now.`);
    case "acct-reinstate": return set("revoke-undone", ws,
      `${who} undid ending the accountant's access.`);
    case "acct-share": return set("shared", { kind: "accountant",
      id: `${a.draft.kind}-${a.draft.ref}`, label: `Shared ${a.draft.kind
      } ${a.draft.ref}` }, `${who} shared a ${a.draft.kind} with the ` +
      "accountant.");
    case "acct-unshare": return set("share-undone", item(a.id),
      `${who} took back a share just made.`);
    case "acct-withdraw": return set("withdrawn", item(a.id),
      `${who} took a shared item back from the accountant.`);
    case "acct-rewind": return set("withdraw-undone", item(a.id),
      `${who} shared an item with the accountant again.`);
    case "acct-comment": return set("comment", item(a.shareId),
      `${who} added a comment as ${a.side} on a shared item.`);
    case "acct-uncomment": return set("comment-undone", ws,
      `${who} took back a comment.`);
    case "acct-resolve": return set("resolved", item(a.shareId),
      `${who} marked a comment thread resolved.`);
    case "acct-reopen": return set("reopened", item(a.shareId),
      `${who} reopened a comment thread.`);
    case "acct-view": return set("viewed", item(a.shareId),
      `${a.by} opened a shared item.`);
  }
}
