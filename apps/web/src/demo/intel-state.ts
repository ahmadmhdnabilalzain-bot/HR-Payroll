import { mirrorFlags } from "../intel/workforce/flags";
import { cleanReason, isDeclineReason } from "./decline-reason";
import {
  FLAG_DEFAULTS,
  PROFILE_DEFAULTS,
  type IntelSettings,
  type ModuleId,
} from "../intel/workforce/types";

/**
 * Workforce intelligence during the demo: module flags, the settings HR
 * entered, org-merge drafts and money proposals. Its own slice: nothing
 * here is an approval, so HR's "Waiting for a decision" never moves, and
 * nothing here ever writes to live data (a draft is a copy).
 */

export interface DraftUnit {
  id: string;
  name: string;
  /** The live department the unit started as; null for a new unit. */
  from: string | null;
}

export interface Draft {
  id: string;
  name: string;
  createdOn: string;
  units: DraftUnit[];
  /** Person id to unit id. */
  assign: Record<string, string>;
  /** Person ids marked redundant in this draft. */
  redundant: string[];
  /** Person id to manager id (null: no manager); starts as live. */
  managers: Record<string, string | null>;
  /** Shared read-only with the General manager. */
  shared: boolean;
}

export type ProposalKind = "emiratisation" | "pay-equity";
export type ProposalStatus = "open" | "signed-off" | "declined";

export interface Proposal {
  id: string;
  kind: ProposalKind;
  title: string;
  summary: string;
  /** Monthly cost in fils. */
  monthlyFils: bigint;
  status: ProposalStatus;
  by: string;
  on: string;
  decidedBy: string | null;
  /** The reason it was declined with (decline-reason.ts), or null. */
  declineReason: string | null;
}

export interface IntelState {
  flags: Record<ModuleId, boolean>;
  settings: IntelSettings;
  drafts: Draft[];
  nextDraft: number;
  proposals: Proposal[];
  nextProposal: number;
}

export interface IntelSlice { intel: IntelState }

export const INTEL_INITIAL: IntelSlice = { intel: {
  flags: { ...FLAG_DEFAULTS.demo }, settings: { ...PROFILE_DEFAULTS.bank },
  drafts: [], nextDraft: 1, proposals: [], nextProposal: 1 } };

export type IntelOp =
  | { op: "flag"; id: ModuleId; on: boolean }
  | { op: "settings"; patch: Partial<IntelSettings> }
  | { op: "draft-new"; name: string; on: string; units: DraftUnit[];
    assign: Record<string, string>;
    managers: Record<string, string | null> }
  | { op: "move"; draftId: string; personId: string; unitId: string }
  | { op: "merge"; draftId: string; from: string; into: string }
  | { op: "rename"; draftId: string; unitId: string; name: string }
  | { op: "add-unit"; draftId: string; name: string }
  | { op: "redundant"; draftId: string; personId: string; on: boolean }
  | { op: "manager"; draftId: string; personId: string;
    managerId: string | null }
  | { op: "share"; draftId: string; on: boolean }
  | { op: "delete"; draftId: string }
  | { op: "proposal"; kind: ProposalKind; title: string; summary: string;
    monthlyFils: bigint; by: string; on: string }
  | { op: "decide"; id: string; status: "signed-off"; by: string }
  | { op: "decide"; id: string; status: "declined"; by: string;
    reason: string };

export type IntelAction = { type: "intel" } & IntelOp;

const put = <S extends IntelSlice>(s: S, intel: IntelState): S => {
  mirrorFlags(intel.flags);
  return { ...s, intel };
};

const editDraft = (i: IntelState, id: string,
  f: (d: Draft) => Draft | null): IntelState => {
  const at = i.drafts.findIndex((d) => d.id === id);
  if (at < 0) return i;
  const next = f(i.drafts[at]!);
  if (next === null) return i;
  return { ...i, drafts: i.drafts.map((d, k) => k === at ? next : d) };
};

function mergeUnits(d: Draft, from: string, into: string): Draft | null {
  if (from === into || !d.units.some((u) => u.id === from) ||
    !d.units.some((u) => u.id === into)) return null;
  const assign = Object.fromEntries(Object.entries(d.assign).map(
    ([p, u]) => [p, u === from ? into : u]));
  return { ...d, assign, units: d.units.filter((u) => u.id !== from) };
}

function addUnit(d: Draft, name: string): Draft | null {
  const n = name.trim();
  if (n === "") return null;
  let k = d.units.length + 1;
  while (d.units.some((u) => u.id === `u-new-${String(k)}`)) k += 1;
  return { ...d, units: [...d.units,
    { id: `u-new-${String(k)}`, name: n, from: null }] };
}

function reduceDraft(i: IntelState, a: IntelOp): IntelState {
  switch (a.op) {
    case "draft-new": {
      const id = `draft-${String(i.nextDraft)}`;
      const draft: Draft = { id, name: a.name.trim() || "Untitled draft",
        createdOn: a.on, units: a.units, assign: a.assign,
        redundant: [], managers: a.managers, shared: false };
      return { ...i, drafts: [...i.drafts, draft],
        nextDraft: i.nextDraft + 1 };
    }
    case "move": return editDraft(i, a.draftId, (d) =>
      !d.units.some((u) => u.id === a.unitId) ||
      d.assign[a.personId] === undefined ||
      d.assign[a.personId] === a.unitId ? null
        : { ...d, assign: { ...d.assign, [a.personId]: a.unitId } });
    case "merge": return editDraft(i, a.draftId, (d) =>
      mergeUnits(d, a.from, a.into));
    case "rename": return editDraft(i, a.draftId, (d) =>
      a.name.trim() === "" ? null : { ...d, units: d.units.map((u) =>
        u.id === a.unitId ? { ...u, name: a.name.trim() } : u) });
    case "add-unit": return editDraft(i, a.draftId, (d) =>
      addUnit(d, a.name));
    case "redundant": return editDraft(i, a.draftId, (d) => {
      const has = d.redundant.includes(a.personId);
      if (has === a.on || d.assign[a.personId] === undefined) return null;
      return { ...d, redundant: a.on ? [...d.redundant, a.personId]
        : d.redundant.filter((x) => x !== a.personId) };
    });
    case "manager": return editDraft(i, a.draftId, (d) =>
      d.managers[a.personId] === a.managerId ? null
        : { ...d, managers: { ...d.managers,
          [a.personId]: a.managerId } });
    case "share": return editDraft(i, a.draftId, (d) =>
      d.shared === a.on ? null : { ...d, shared: a.on });
    case "delete": return i.drafts.some((d) => d.id === a.draftId)
      ? { ...i, drafts: i.drafts.filter((d) => d.id !== a.draftId) } : i;
    default: return i;
  }
}

export function reduceIntel<S extends IntelSlice>(s: S, a: IntelAction): S {
  const i = s.intel;
  switch (a.op) {
    case "flag": return i.flags[a.id] === a.on ? s
      : put(s, { ...i, flags: { ...i.flags, [a.id]: a.on } });
    case "settings": return put(s, { ...i,
      settings: { ...i.settings, ...a.patch } });
    case "proposal": {
      const p: Proposal = { id: `prop-${String(i.nextProposal)}`,
        kind: a.kind, title: a.title, summary: a.summary,
        monthlyFils: a.monthlyFils, status: "open", by: a.by, on: a.on,
        decidedBy: null, declineReason: null };
      return put(s, { ...i, proposals: [...i.proposals, p],
        nextProposal: i.nextProposal + 1 });
    }
    case "decide": {
      const p = i.proposals.find((x) => x.id === a.id);
      if (p === undefined || p.status !== "open") return s;
      // A decline is refused without a valid reason; it is stored trimmed.
      if (a.status === "declined" && !isDeclineReason(a.reason)) return s;
      const reason = a.status === "declined" ? cleanReason(a.reason) : null;
      return put(s, { ...i, proposals: i.proposals.map((x) => x.id === a.id
        ? { ...x, status: a.status, decidedBy: a.by, declineReason: reason }
        : x) });
    }
    default: {
      const next = reduceDraft(i, a);
      return next === i ? s : put(s, next);
    }
  }
}
