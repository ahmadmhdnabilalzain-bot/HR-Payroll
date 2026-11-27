import type { GovStatus } from "./data/expiry-types";
import type { Role } from "./state";

/**
 * bb6: what is done during the demo on Documents expiring, Government
 * letters and Waiting on HR. One slice, like verify-state.ts: every
 * entry names who, their role and the demo's date, and has an undo.
 * Nothing here is a decision: none of it feeds "Waiting for a
 * decision". Files are names only (a fictional file chip), never bytes.
 */
export interface Who { by: string; role: Role; on: string }

/** A renewal started from an expiry row: the task it made (seam). */
export interface Renewal extends Who {
  rowId: string;
  /** The in-app task (bb4's shared task list when it lands). */
  taskId: string;
  assigneeId: string;
  dueDate: string;
  /** The employee told in the app (null for a company licence). */
  notifiedId: string | null;
}

export interface Upload extends Who { rowId: string; fileName: string }

export interface GovComment extends Who {
  id: string;
  letterId: string;
  text: string;
}

export interface GovReply extends Who { letterId: string; text: string }

export interface ExpirySlice {
  /** Expiry row id to the renewal started for it. */
  renewals: Record<string, Renewal>;
  /** Expiry row id to the renewal an employee uploaded. */
  expiryUploads: Record<string, Upload>;
  /** Letter id to its status set in the demo. */
  govStatus: Record<string, GovStatus>;
  /** Letter id to the HR person it was handed to. */
  govOwner: Record<string, string>;
  govComments: GovComment[];
  /** Letter id to the reply drafted for it. */
  govReplies: Record<string, GovReply>;
  /** Counter for ids: made in the reducer, so StrictMode stays sound. */
  nextExpiry: number;
}

export type ExpiryAction =
  | { type: "expiry-renew"; draft: Omit<Renewal, "taskId"> }
  | { type: "expiry-unrenew"; rowId: string }
  | { type: "expiry-upload"; upload: Upload }
  | { type: "expiry-unupload"; rowId: string }
  | { type: "gov-status"; id: string; status: GovStatus | null }
  | { type: "gov-assign"; id: string; ownerId: string | null }
  | { type: "gov-comment"; draft: Omit<GovComment, "id"> }
  | { type: "gov-uncomment"; id: string }
  | { type: "gov-reply"; reply: GovReply }
  | { type: "gov-unreply"; letterId: string };

export const EXPIRY_INITIAL: ExpirySlice = { renewals: {},
  expiryUploads: {}, govStatus: {}, govOwner: {}, govComments: [],
  govReplies: {}, nextExpiry: 1 };

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

/** The id the next renewal task gets (for a toast's undo). */
export const nextRenewalTaskId = (s: ExpirySlice): string =>
  `renewal-task-${s.nextExpiry}`;

export function reduceExpiry<S extends ExpirySlice>(s: S, a: ExpiryAction)
  : S {
  switch (a.type) {
    case "expiry-renew": return { ...s, nextExpiry: s.nextExpiry + 1,
      renewals: { ...s.renewals, [a.draft.rowId]: { ...a.draft,
        taskId: nextRenewalTaskId(s) } } };
    case "expiry-unrenew":
      return { ...s, renewals: without(s.renewals, a.rowId) };
    case "expiry-upload": return { ...s,
      expiryUploads: { ...s.expiryUploads,
        [a.upload.rowId]: a.upload } };
    case "expiry-unupload":
      return { ...s, expiryUploads: without(s.expiryUploads, a.rowId) };
    case "gov-status": return { ...s, govStatus: a.status === null
      ? without(s.govStatus, a.id)
      : { ...s.govStatus, [a.id]: a.status } };
    case "gov-assign": return { ...s, govOwner: a.ownerId === null
      ? without(s.govOwner, a.id)
      : { ...s.govOwner, [a.id]: a.ownerId } };
    case "gov-comment": return { ...s, nextExpiry: s.nextExpiry + 1,
      govComments: [...s.govComments,
        { ...a.draft, id: `gc-new-${s.nextExpiry}` }] };
    case "gov-uncomment": return { ...s,
      govComments: s.govComments.filter((c) => c.id !== a.id) };
    case "gov-reply": return { ...s,
      govReplies: { ...s.govReplies, [a.reply.letterId]: a.reply } };
    case "gov-unreply":
      return { ...s, govReplies: without(s.govReplies, a.letterId) };
  }
}
