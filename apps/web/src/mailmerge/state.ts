import type {
  Letterhead,
  RequestTypeId,
} from "../demo/data/signing-types";
import type { Lang } from "../i18n/types";
import type { Category } from "./library";

/**
 * Mail merge during the demo: the templates HR keeps (cloned from the
 * library or written), and every batch of letters made from one. A
 * batch is a record of what was asked and what came of it; the letters
 * themselves live in the request store (asks-state) like any letter, so
 * they are signed along the chain the Who-signs table gives. Append
 * only: a template edit replaces by id but each save is an audit line.
 */
export interface MergeTemplate {
  id: string;
  name: string;
  category: Category;
  lang: Lang;
  /** The text, with `{{field}}` markers. */
  body: string;
  /** The line above the letter; may hold fields. */
  addressee: string;
  signing: RequestTypeId;
  letterhead: Letterhead;
  /** The library sample it was cloned from, if any. */
  from: string | null;
}

/** Why a person's letter was not made. */
export interface Reason {
  code: "missing" | "unknown" | "no-chain" | "gone";
  keys: string[];
}

export interface BatchRow {
  employeeId: string;
  name: string;
  /** The request made for this person, or null when it failed. */
  askId: string | null;
  reason: Reason | null;
}

export interface Batch {
  id: string;
  seq: number;
  templateId: string;
  templateName: string;
  lang: Lang;
  by: string;
  on: string;
  rows: BatchRow[];
}

export interface MailMergeSlice {
  mmTemplates: MergeTemplate[];
  mmBatches: Batch[];
  /** Counter for ids: made in the reducer (StrictMode safe). */
  mmSeq: number;
}

export type MailMergeAction =
  | { type: "mm-template-save"; template: MergeTemplate; what: Saved }
  | { type: "mm-batch"; batch: Omit<Batch, "id" | "seq"> };

export type Saved = "created" | "edited" | "cloned";

export const MM_INITIAL: MailMergeSlice = { mmTemplates: [],
  mmBatches: [], mmSeq: 1 };

export const templateId = (n: number): string => `mm-tpl-${n}`;
export const batchId = (n: number): string => `mm-batch-${n}`;

export function reduceMailMerge<S extends MailMergeSlice>(s: S,
  a: MailMergeAction): S {
  const n = s.mmSeq;
  if (a.type === "mm-batch") {
    const batch: Batch = { ...a.batch, id: batchId(n), seq: n };
    return { ...s, mmBatches: [batch, ...s.mmBatches], mmSeq: n + 1 };
  }
  const t = a.template;
  const has = t.id !== "" && s.mmTemplates.some((x) => x.id === t.id);
  const saved = t.id === "" ? { ...t, id: templateId(n) } : t;
  return { ...s, mmSeq: n + 1, mmTemplates: has
    ? s.mmTemplates.map((x) => x.id === saved.id ? saved : x)
    : [saved, ...s.mmTemplates] };
}
