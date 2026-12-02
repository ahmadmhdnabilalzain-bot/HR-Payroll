import { feedOf, resolveDoc } from "../docs/catalogue";
import { isDocKind } from "../docs/kinds";
import type { DocOp } from "../docs/docs-state";
import type { AuditAddition } from "./audit-state";
import type { DemoData } from "./data/types";
import { CHAIRMAN } from "./sign-in";
import type { DemoState } from "./state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

const docIdOf = (a: DocOp): string => a.op === "open" ? a.open.docId
  : a.op === "add" ? a.add.docId : a.op === "share" ? a.share.docId
    : a.op === "hide" ? "" : a.docId;

/**
 * The audit line for each step on a document: who opened whose
 * paper, who was refused, who showed a number, who took a copy, who
 * added a version, who sent it on. The trail is append only. A number
 * is never written, only that it was shown.
 */
export function docAudit(a: DocOp, s: DemoState, d: DemoData,
  make: Make, seat: string): AuditAddition | null {
  // The chairman sits in the General manager's seat but is not that
  // person: the line says who really opened it.
  const who = s.readOnly ? CHAIRMAN.name.en : seat;
  const id = docIdOf(a);
  const [kind = "", ...rest] = id.split("/");
  const doc = isDocKind(kind) ? resolveDoc({ d, s }, kind, rest.join("/"))
    : null;
  const title = doc === null ? "a document" : doc.title.toLowerCase();
  const of = doc?.holderId == null || doc.holderName === "" ? ""
    : ` of ${doc.holderName}`;
  // A paper in the expiry feed has an item page (kind "document"); the
  // rest have none, so their entries name the file and link nowhere.
  const feed = feedOf(d).some((r) => r.id === rest.join("/"));
  const subject = { kind: feed ? "document" : "doc-file",
    id: feed ? rest.join("/") : id, label: doc === null
      ? "Document" : `${doc.title}${of}`,
  ...(doc?.holderId == null ? {} : { personId: doc.holderId }) };
  const name = (p: string): string => d.employee(p).name.en;
  switch (a.op) {
    case "open": return a.open.refused
      ? make("people.document-refused", "people", subject,
        `${who} tried to open ${title}${of}; it was not shown to them.`)
      : make("people.document-opened", "people", subject,
        `${who} opened ${title}${of}.`);
    case "show": return make("people.document-number-shown", "people",
      subject, `${who} showed the number of ${title}${of}.`);
    case "take": return make(a.how === "print"
      ? "people.document-printed" : "people.document-downloaded",
    "people", subject, `${who} ${a.how === "print" ? "printed"
      : a.how === "original" ? "downloaded the original of"
        : a.how === "draft" ? "downloaded a draft copy of"
          : "downloaded a watermarked copy of"} ${title}${of}.`);
    case "add": return make("people.document-version-added", "people",
      subject, `${who} added version ${a.add.version} of ${title}${of}.`);
    case "unadd": return make("people.document-version-removed",
      "people", subject, `${who} took back version ${a.version} of ` +
      `${title}${of}.`);
    case "share": return make("people.document-shared", "people",
      subject, `${who} sent ${title}${of} to ${name(a.share.toId)}.`);
    case "hide": return null;
  }
}
