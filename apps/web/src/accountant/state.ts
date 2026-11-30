import type { Stamp } from "../setup/access/state";
import type {
  Change,
  Comment,
  Grant,
  Share,
  ShareKind,
  Side,
  View,
} from "./model";

/**
 * The accountant workspace's slice of the demo store: append only,
 * every entry names who did it and on which demo day, and each has an
 * undo. Comments are never edited; a resolved thread can be reopened.
 */
export interface AcctSlice {
  acctGrant: Grant | null;
  /** The window ended by a person before its end date. */
  acctRevoked: Stamp | null;
  acctChanges: Change[];
  acctShares: Share[];
  acctComments: Comment[];
  /** Share ids whose thread is marked resolved. */
  acctResolved: string[];
  acctViews: View[];
  /** Counter for ids, made in the reducer so StrictMode stays sound. */
  nextAcct: number;
}

export interface ShareDraft {
  kind: ShareKind;
  ref: string;
  note: string;
  stamp: Stamp;
}

export type AcctAction =
  | { type: "acct-grant"; grant: Grant }
  | { type: "acct-ungrant" }
  | { type: "acct-extend"; toIso: string; stamp: Stamp }
  | { type: "acct-extend-undo"; toIso: string; id: string }
  | { type: "acct-revoke"; stamp: Stamp }
  | { type: "acct-reinstate" }
  | { type: "acct-share"; draft: ShareDraft }
  | { type: "acct-unshare"; id: string }
  | { type: "acct-withdraw"; id: string; stamp: Stamp }
  | { type: "acct-rewind"; id: string }
  | { type: "acct-comment"; shareId: string; side: Side; by: string;
    on: string; text: string }
  | { type: "acct-uncomment"; id: string }
  | { type: "acct-resolve"; shareId: string }
  | { type: "acct-reopen"; shareId: string }
  | { type: "acct-view"; shareId: string; by: string; on: string };

export const ACCT_ACTIONS: readonly AcctAction["type"][] = ["acct-grant",
  "acct-ungrant", "acct-extend", "acct-extend-undo", "acct-revoke",
  "acct-reinstate", "acct-share", "acct-unshare", "acct-withdraw",
  "acct-rewind", "acct-comment", "acct-uncomment", "acct-resolve",
  "acct-reopen", "acct-view"];

export const ACCT_INITIAL: AcctSlice = { acctGrant: null,
  acctRevoked: null, acctChanges: [], acctShares: [], acctComments: [],
  acctResolved: [], acctViews: [], nextAcct: 1 };

const next = <S extends AcctSlice>(s: S): S =>
  ({ ...s, nextAcct: s.nextAcct + 1 });

const change = <S extends AcctSlice>(s: S, what: Change["what"],
  toIso: string | null, stamp: Stamp): S => ({ ...next(s),
  acctChanges: [...s.acctChanges, { id: `acct-chg-${s.nextAcct}`, what,
    toIso, stamp }] });

function reduceShares<S extends AcctSlice>(s: S, a: AcctAction): S {
  switch (a.type) {
    case "acct-share":
      return { ...next(s), acctShares: [...s.acctShares,
        { id: `acct-shr-${s.nextAcct}`, kind: a.draft.kind,
          ref: a.draft.ref, on: a.draft.stamp.on, note: a.draft.note,
          stamp: a.draft.stamp, withdrawn: null }] };
    case "acct-unshare":
      return { ...s, acctShares: s.acctShares.filter((x) => x.id !== a.id) };
    case "acct-withdraw":
      return { ...s, acctShares: s.acctShares.map((x) => x.id === a.id
        ? { ...x, withdrawn: a.stamp } : x) };
    case "acct-rewind":
      return { ...s, acctShares: s.acctShares.map((x) => x.id === a.id
        ? { ...x, withdrawn: null } : x) };
    default: return s;
  }
}

function reduceTalk<S extends AcctSlice>(s: S, a: AcctAction): S {
  switch (a.type) {
    case "acct-comment":
      // A new word from the accountant opens a resolved thread again.
      return { ...next(s), acctComments: [...s.acctComments,
        { id: `acct-cmt-${s.nextAcct}`, shareId: a.shareId, side: a.side,
          by: a.by, on: a.on, text: a.text.trim() }],
      acctResolved: a.side === "accountant" ? s.acctResolved.filter((x) =>
        x !== a.shareId) : s.acctResolved };
    case "acct-uncomment":
      return { ...s, acctComments: s.acctComments.filter((c) =>
        c.id !== a.id) };
    case "acct-resolve":
      return s.acctResolved.includes(a.shareId) ? s : { ...s,
        acctResolved: [...s.acctResolved, a.shareId] };
    case "acct-reopen":
      return { ...s, acctResolved: s.acctResolved.filter((x) =>
        x !== a.shareId) };
    case "acct-view":
      return { ...next(s), acctViews: [...s.acctViews, {
        id: `acct-view-${s.nextAcct}`, n: s.acctViews.length + 1,
        shareId: a.shareId, by: a.by, on: a.on }] };
    default: return s;
  }
}

export function reduceAcct<S extends AcctSlice>(s: S, a: AcctAction): S {
  switch (a.type) {
    case "acct-grant":
      return { ...change(s, "given", null, a.grant.stamp),
        acctGrant: a.grant, acctRevoked: null };
    case "acct-ungrant":
      return { ...s, acctGrant: null, acctRevoked: null, acctChanges: [] };
    case "acct-extend":
      return s.acctGrant === null ? s : { ...change(s, "extended", a.toIso,
        a.stamp), acctGrant: { ...s.acctGrant, toIso: a.toIso } };
    case "acct-extend-undo":
      return s.acctGrant === null ? s : { ...s,
        acctGrant: { ...s.acctGrant, toIso: a.toIso },
        acctChanges: s.acctChanges.filter((c) => c.id !== a.id) };
    case "acct-revoke":
      return { ...change(s, "revoked", null, a.stamp),
        acctRevoked: a.stamp };
    case "acct-reinstate":
      return { ...s, acctRevoked: null, acctChanges: s.acctChanges
        .filter((c) => c.what !== "revoked") };
    default: return reduceTalk(reduceShares(s, a), a);
  }
}
