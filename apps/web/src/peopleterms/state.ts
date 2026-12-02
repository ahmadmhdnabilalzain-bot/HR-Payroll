import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { Role } from "../demo/state";
import {
  type Assignment,
  type Category,
  type CategoryVersion,
  categoriesOf,
  type Iso,
  openChange,
  type PolicyEdit,
  type PolicyVersion,
  type Terms,
  type TermsChange,
  validCategoryList,
} from "./model";

/**
 * Employee terms, pay terms, payroll policy defaults and categories
 * (PEO-004, PEO-028). One slice in the demo store. Every action carries
 * its own date and author: nothing here reads a clock. Nothing is edited
 * in place: a policy, a category list and a terms change are new rows,
 * and an assignment is a new line. Nothing outside this slice reads it,
 * so no headcount or headline figure elsewhere can move.
 */
export interface PtermsSlice {
  ptPolicy: PolicyVersion[];
  ptChanges: TermsChange[];
  ptCategories: CategoryVersion[];
  ptAssign: Assignment[];
}

export type PtermsAction =
  | { type: "pt-policy-save"; values: PolicyEdit; effectiveOn: Iso;
    by: string; on: Iso }
  | { type: "pt-terms-propose"; employeeId: string; effectiveOn: Iso;
    terms: Terms; reason: string; by: string; on: Iso }
  | { type: "pt-terms-signoff"; id: string; by: string; on: Iso;
    role: Role }
  /** A decline is recorded only with its reason (decline-reason.ts). */
  | { type: "pt-terms-decline"; id: string; by: string; on: Iso;
    role: Role; reason: string }
  | { type: "pt-terms-takeback"; id: string; by: string; on: Iso }
  | { type: "pt-cat-save"; list: Category[]; by: string; on: Iso }
  | { type: "pt-cat-assign"; employeeId: string; categoryId: string;
    effectiveOn: Iso; by: string; on: Iso }
  | { type: "pt-cat-undo"; employeeId: string; by: string; on: Iso };

export const PTERMS_INITIAL: PtermsSlice = { ptPolicy: [], ptChanges: [],
  ptCategories: [], ptAssign: [] };

/** Every action type the reducer handles. */
export const PT_TYPES: Record<PtermsAction["type"], true> = {
  "pt-policy-save": true, "pt-terms-propose": true,
  "pt-terms-signoff": true, "pt-terms-decline": true,
  "pt-terms-takeback": true, "pt-cat-save": true, "pt-cat-assign": true,
  "pt-cat-undo": true };

const decide = (s: PtermsSlice, id: string, status: "signed" | "declined",
  by: string, on: Iso, role: Role, why?: string): PtermsSlice => {
  const c = s.ptChanges.find((x) => x.id === id);
  // Only the General manager decides, never the one who proposed, and a
  // decided change stays as it was decided.
  if (c === undefined || c.status !== "proposed" || role !== "gm" ||
    c.proposedBy === by) return s;
  return { ...s, ptChanges: s.ptChanges.map((x) => x.id === id
    ? { ...x, status, decidedBy: by, decidedOn: on,
      ...(why === undefined ? {} : { declineReason: why }) } : x) };
};

export function reducePterms<S extends PtermsSlice>(s: S,
  a: PtermsAction): S {
  switch (a.type) {
    case "pt-policy-save":
      return { ...s, ptPolicy: [...s.ptPolicy, { ...a.values,
        version: s.ptPolicy.length + 1, effectiveOn: a.effectiveOn,
        by: a.by, on: a.on }] };
    case "pt-terms-propose": {
      // One open proposal per person: a second click changes nothing.
      if (openChange(s.ptChanges, a.employeeId) !== null) return s;
      return { ...s, ptChanges: [...s.ptChanges, {
        id: `ptc-${s.ptChanges.length + 1}`, employeeId: a.employeeId,
        effectiveOn: a.effectiveOn, terms: a.terms,
        reason: a.reason.trim(), proposedBy: a.by, proposedOn: a.on,
        status: "proposed", decidedBy: null, decidedOn: null }] };
    }
    case "pt-terms-signoff":
      return { ...s, ...decide(s, a.id, "signed", a.by, a.on, a.role) };
    case "pt-terms-decline":
      if (!isDeclineReason(a.reason)) return s;
      return { ...s, ...decide(s, a.id, "declined", a.by, a.on, a.role,
        cleanReason(a.reason)) };
    case "pt-terms-takeback": {
      const c = s.ptChanges.find((x) => x.id === a.id);
      if (c === undefined || c.status !== "proposed") return s;
      return { ...s, ptChanges: s.ptChanges.map((x) => x.id === a.id
        ? { ...x, status: "taken-back", decidedBy: a.by,
          decidedOn: a.on } : x) };
    }
    case "pt-cat-save": {
      if (!validCategoryList(a.list, categoriesOf(s.ptCategories))) {
        return s;
      }
      return { ...s, ptCategories: [...s.ptCategories, {
        version: s.ptCategories.length + 1, by: a.by, on: a.on,
        list: a.list }] };
    }
    case "pt-cat-assign": {
      if (!categoriesOf(s.ptCategories).some((c) =>
        c.id === a.categoryId)) return s;
      const last = s.ptAssign.filter((x) => x.employeeId ===
        a.employeeId && x.status === "in").at(-1);
      if (last?.categoryId === a.categoryId) return s;
      return { ...s, ptAssign: [...s.ptAssign, {
        id: `pta-${s.ptAssign.length + 1}`, employeeId: a.employeeId,
        categoryId: a.categoryId, effectiveOn: a.effectiveOn, by: a.by,
        on: a.on, status: "in" }] };
    }
    case "pt-cat-undo": {
      const last = s.ptAssign.filter((x) => x.employeeId ===
        a.employeeId && x.status === "in").at(-1);
      if (last === undefined) return s;
      return { ...s, ptAssign: s.ptAssign.map((x) => x.id === last.id
        ? { ...x, status: "taken-back" } : x) };
    }
  }
}
