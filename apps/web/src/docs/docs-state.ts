import type { Role } from "../demo/state";

/**
 * What happens to documents during the demo, in one slice behind one
 * action type (`doc`). Every entry names who, their role and the
 * demo's date; the audit trail line is added by docs-audit.ts. The
 * files themselves are never stored: a new version keeps a name and a
 * size, like the Files screen's uploads.
 */
export interface DocOpen { docId: string; by: string; role: Role;
  on: string; refused: boolean;
  /** The chairman (read only): `by` is the General manager's seat. */
  chairman?: boolean }
export interface DocAdd { docId: string; version: number;
  fileName: string; bytes: number; note: string; by: string; on: string;
  expiresOn: string | null }
export interface DocShare { docId: string; by: string; toId: string;
  on: string }

export interface DocsSlice {
  docOpens: DocOpen[];
  /** `<person>|<docId>`: that person tapped Show number. */
  docShown: string[];
  docAdded: DocAdd[];
  docShares: DocShare[];
  /** Downloads and prints, newest last (for "Opened by" counts). */
  docTaken: { docId: string; by: string; how: DocTake; on: string }[];
}

export type DocTake = "original" | "watermarked" | "print" | "draft";

export type DocOp =
  | { op: "open"; open: DocOpen }
  | { op: "show"; key: string; docId: string; by: string; on: string }
  | { op: "hide"; key: string }
  | { op: "take"; docId: string; by: string; how: DocTake; on: string }
  | { op: "add"; add: DocAdd }
  | { op: "unadd"; docId: string; version: number }
  | { op: "share"; share: DocShare };

export type DocAction = { type: "doc"; op: DocOp };

export const DOCS_INITIAL: DocsSlice = { docOpens: [], docShown: [],
  docAdded: [], docShares: [], docTaken: [] };

export const shownKey = (by: string, docId: string): string =>
  `${by}|${docId}`;

export function reduceDocs<S extends DocsSlice>(s: S, op: DocOp): S {
  switch (op.op) {
    case "open": return { ...s, docOpens: [...s.docOpens, op.open] };
    case "show": return s.docShown.includes(op.key) ? s
      : { ...s, docShown: [...s.docShown, op.key] };
    case "hide": return !s.docShown.includes(op.key) ? s
      : { ...s, docShown: s.docShown.filter((k) => k !== op.key) };
    case "take": return { ...s, docTaken: [...s.docTaken, { docId: op.docId,
      by: op.by, how: op.how, on: op.on }] };
    case "add": return { ...s, docAdded: [...s.docAdded, op.add] };
    case "unadd": return { ...s, docAdded: s.docAdded.filter((x) =>
      !(x.docId === op.docId && x.version === op.version)) };
    case "share": return { ...s, docShares: [...s.docShares, op.share] };
  }
}
