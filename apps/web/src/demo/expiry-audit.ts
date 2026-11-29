import type { AuditAddition } from "./audit-state";
import type { DemoData } from "./data/types";
import type { ExpiryAction } from "./expiry-state";
import type { DemoState } from "./state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * bb6: the audit line for each step on Documents expiring and
 * Government letters (the provider appends it; the trail is append
 * only, so an undo is an entry too). No ID number is ever written.
 */
export function expiryAudit(a: ExpiryAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const row = (id: string) => d.expiry.feed().find((r) => r.id === id);
  const paper = (id: string): AuditAddition["subject"] => {
    const r = row(id);
    return { kind: "document", id, label: r === undefined ? "Document"
      : `${r.display.kind}, ${r.holderName}` };
  };
  const letter = (id: string): AuditAddition["subject"] => {
    const l = d.expiry.govLetters().find((x) => x.id === id);
    return { kind: "government-letter", id,
      label: l === undefined ? "Government letter"
        : `${l.authority}: ${l.subject}` };
  };
  const letterOf = (id: string) => letter(id).label;
  switch (a.type) {
    case "expiry-renew": return make("people.renewal-started", "people",
      paper(a.draft.rowId), `${who} started a renewal: ` +
      `${paper(a.draft.rowId).label}.`);
    case "expiry-unrenew": return make("people.renewal-undone", "people",
      paper(a.rowId), `${who} undid a renewal: ${paper(a.rowId).label}.`);
    case "expiry-upload": return make("people.renewal-uploaded",
      "people", paper(a.upload.rowId), `${who} uploaded a renewed ` +
      `paper: ${paper(a.upload.rowId).label}.`);
    case "expiry-unupload": return make("people.renewal-upload-undone",
      "people", paper(a.rowId), `${who} took back an upload: ` +
      `${paper(a.rowId).label}.`);
    case "gov-status": {
      const word = a.status === null ? "its earlier status"
        : d.expiry.govStatusWord[a.status];
      return make("people.gov-letter-status", "people", letter(a.id),
        `${who} set ${letterOf(a.id)} to ${word}.`);
    }
    case "gov-assign": {
      const to = a.ownerId === null ? "its first owner"
        : d.employee(a.ownerId).name.en;
      return make("people.gov-letter-assigned", "people", letter(a.id),
        `${who} handed ${letterOf(a.id)} to ${to}.`);
    }
    case "gov-comment": return make("people.gov-letter-comment", "people",
      letter(a.draft.letterId), `${who} commented on ` +
      `${letterOf(a.draft.letterId)}.`);
    case "gov-uncomment": {
      const c = s.govComments.find((x) => x.id === a.id);
      return c === undefined ? null : make("people.gov-letter-uncomment",
        "people", letter(c.letterId), `${who} removed a comment on ` +
        `${letterOf(c.letterId)}.`);
    }
    case "gov-reply": return make("people.gov-letter-reply", "people",
      letter(a.reply.letterId), `${who} drafted a reply to ` +
      `${letterOf(a.reply.letterId)}.`);
    case "gov-unreply": return make("people.gov-letter-reply-undone",
      "people", letter(a.letterId), `${who} removed the draft reply to ` +
      `${letterOf(a.letterId)}.`);
  }
}
