import type { AuditAddition } from "../demo/audit-state";
import type { DemoState } from "../demo/state";
import { TARGET_WORD } from "./checks";
import type { DocreadAction } from "./docread-state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit line for a document step: who, what step, the target, the
 * kind of document and the file's hash. NEVER the supplier, number,
 * amount, file name or any text from the document.
 */
export function docreadAudit(a: DocreadAction, s: DemoState, make: Make,
  who: string): AuditAddition | null {
  const subj = (id: string): AuditAddition["subject"] =>
    ({ kind: "document-reading", id, label: "A document" });
  const read = (id: string) => s.readings.find((r) => r.id === id);
  const draft = (id: string) => s.drafts.find((d) => d.id === id);
  switch (a.type) {
    case "docread-add": {
      const r = a.readings[0];
      if (r === undefined) return null;
      const kinds = a.readings.map((x) => x.result.ok ? x.result.docClass
        : "unreadable");
      return make("people.document-read", "people", subj(r.id),
        `${who} attached ${a.readings.length === 1 ? "a document"
          : `${a.readings.length} documents`} for ${TARGET_WORD[r.target]}` +
        `; read as ${kinds.join(", ")}; file hash ` +
        `${a.readings.map((x) => x.hash).join(", ")}.`);
    }
    case "docread-prepare": {
      const r = read(a.draft.readingId);
      return make("people.document-draft-prepared", "people",
        subj(a.draft.readingId), `${who} prepared a draft for ` +
        `${TARGET_WORD[a.draft.target]} from a document; file hash ` +
        `${r?.hash ?? ""}.`);
    }
    case "docread-unprepare": {
      const d = draft(a.draftId);
      return d === undefined ? null : make("people.document-draft-undone",
        "people", subj(d.readingId), `${who} took back a draft from a ` +
        "document.");
    }
    case "docread-handover": {
      const d = draft(a.draftId);
      return d === undefined ? null : make("people.document-handed-over",
        "people", subj(d.readingId), `${who} sent a draft from a ` +
        `document into ${TARGET_WORD[d.target]}.`);
    }
    case "docread-decide": {
      const d = draft(a.draftId);
      return d === undefined ? null : make(a.verdict === "sign-off"
        ? "people.document-draft-signed-off" : "people.document-draft-" +
        "declined", "people", subj(d.readingId), `${who} ` +
        `${a.verdict === "sign-off" ? "signed off" : "declined"} a draft ` +
        `for ${TARGET_WORD[d.target]} from a document.` +
        (a.verdict === "decline" ? " A reason was given." : ""));
    }
    case "docread-undecide": {
      const d = draft(a.draftId);
      return d === undefined ? null : make("people.document-decision-undone",
        "people", subj(d.readingId), `${who} took back a decision on a ` +
        "draft from a document.");
    }
    case "docread-remove": {
      const r = read(a.id);
      return r === undefined ? null : make("people.document-reading-removed",
        "people", subj(a.id), `${who} removed a reading; file hash ` +
        `${r.hash}.`);
    }
    default: return null;
  }
}
