import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";

/**
 * Selective payments (PAY-049): pay some of a person's net now, hold
 * the rest until HR releases it. One slice in the demo store, like the
 * salary holds (pay/gate/hold-state.ts), and its own thing: a salary
 * hold keeps the WHOLE net out of the file, a split keeps a part out.
 *
 * A split is first "waiting" when the company's setting
 * `selpay.signOff` says two people (HR sets it, the General manager
 * signs it off), else "active" at once (the default, one person). An
 * active split takes only the part now into the salary file. Release
 * moves the rest into the NEXT run's file as a carried amount.
 * Versions of the setting are kept, newest last; nothing is edited.
 */
export type SplitStatus = "waiting" | "active" | "released";
export type SignOff = "one" | "two";

export interface SelSplit {
  employeeId: string;
  /** The net this split was set against, and what is paid now. */
  net: Fils;
  nowFils: Fils;
  /** Basis points when HR set a percent, else null (an amount). */
  basisPoints: bigint | null;
  reason: string;
  status: SplitStatus;
  by: string;
  role: Role;
  on: string;
  /** The second person, when the setting asks for two. */
  signedBy: string | null;
  signedOn: string | null;
  releasedBy: string | null;
  releasedOn: string | null;
}

export interface SelVersion {
  version: number;
  by: string;
  on: string;
  signOff: SignOff;
}

export interface SelPay {
  splits: SelSplit[];
  versions: SelVersion[];
}

export interface SelPaySlice { selPay: SelPay }

export type SelPayAction =
  | { type: "selpay-split"; split: Omit<SelSplit, "status" | "signedBy" |
    "signedOn" | "releasedBy" | "releasedOn"> }
  | { type: "selpay-signoff"; employeeId: string; by: string; on: string }
  | { type: "selpay-release"; employeeId: string; by: string; on: string }
  | { type: "selpay-undo"; employeeId: string; step: "split" | "release" }
  | { type: "selpay-policy"; by: string; on: string; signOff: SignOff };

export const SELPAY_INITIAL: SelPaySlice = {
  selPay: { splits: [], versions: [] } };

/** The setting now: one person unless a version says two. */
export const signOffOf = (s: Pick<SelPaySlice, "selPay">): SignOff =>
  s.selPay.versions.at(-1)?.signOff ?? "one";

const put = (s: SelPay, x: SelSplit): SelPay => ({ ...s,
  splits: s.splits.map((y) => y.employeeId === x.employeeId ? x : y) });

export function reduceSelPay<S extends SelPaySlice>(s: S, a: SelPayAction)
  : S {
  const p = s.selPay;
  const mine = (id: string): SelSplit | undefined =>
    p.splits.find((x) => x.employeeId === id);
  switch (a.type) {
    case "selpay-split": {
      const old = mine(a.split.employeeId);
      if (old?.status === "released") return s;
      const x: SelSplit = { ...a.split, signedBy: null, signedOn: null,
        releasedBy: null, releasedOn: null,
        status: signOffOf(s) === "two" ? "waiting" : "active" };
      return { ...s, selPay: old === undefined
        ? { ...p, splits: [...p.splits, x] } : put(p, x) };
    }
    case "selpay-signoff": {
      const x = mine(a.employeeId);
      // A second person: never the one who set it.
      if (x === undefined || x.status !== "waiting" || x.by === a.by) {
        return s;
      }
      return { ...s, selPay: put(p, { ...x, status: "active",
        signedBy: a.by, signedOn: a.on }) };
    }
    case "selpay-release": {
      const x = mine(a.employeeId);
      if (x === undefined || x.status !== "active") return s;
      return { ...s, selPay: put(p, { ...x, status: "released",
        releasedBy: a.by, releasedOn: a.on }) };
    }
    case "selpay-undo": {
      const x = mine(a.employeeId);
      if (x === undefined) return s;
      if (a.step === "release") {
        return x.status !== "released" ? s : { ...s, selPay: put(p,
          { ...x, status: "active", releasedBy: null,
            releasedOn: null }) };
      }
      return x.status === "released" ? s : { ...s, selPay: { ...p,
        splits: p.splits.filter((y) => y.employeeId !== a.employeeId) } };
    }
    case "selpay-policy":
      return { ...s, selPay: { ...p, versions: [...p.versions,
        { version: p.versions.length + 1, by: a.by, on: a.on,
          signOff: a.signOff }] } };
  }
}
