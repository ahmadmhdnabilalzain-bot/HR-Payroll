import { hrefOf } from "../demo/route";
import type { DocKind } from "./types";

/**
 * `#/doc/<kind>/<subject>[/<field>]`: the one link to a document. The
 * optional field (`expiry`, `number`, `salary`) opens the page that
 * holds it with that field marked. Plain strings, so any screen may
 * build one without importing the viewer.
 */
export function docHref(kind: DocKind, subject: string,
  field?: string): string {
  return hrefOf("doc", kind, subject, ...(field === undefined ? []
    : [field]));
}

/** The link for a document id as the audit and messages hold it
 * (`<kind>/<subject>`). */
export function docRefHref(id: string): string {
  const i = id.indexOf("/");
  return hrefOf("doc", id.slice(0, i), id.slice(i + 1));
}

/** A document that is not in the catalogue (a receipt, a quotation, a
 * case file): who it is for and what it is called, in one subject. */
export const adHocSubject = (holderId: string | null, label: string):
  string => `${holderId ?? "company"}~${label}`;

export function splitSubject(subject: string):
  { holderId: string | null; label: string } {
  const i = subject.indexOf("~");
  if (i < 0) return { holderId: null, label: subject };
  const who = subject.slice(0, i);
  return { holderId: who === "company" ? null : who,
    label: subject.slice(i + 1) };
}
