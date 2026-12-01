import type { Role } from "../demo/state";
import {
  type DocKind,
  type PackTemplate,
  type PersonalDetails,
  type PrePack,
  createDayOne,
  newPack,
  rejectDoc,
  remind,
  savePersonal,
  signDoc,
  uploadDoc,
  verifyDoc,
} from "./model";

/**
 * Pre-boarding slice (B3-P1). OFF by default: the feature reads as on
 * only when HR has saved a version with `enabled: true`. Nothing here
 * reads a clock; every action carries its own date and author. The
 * link token is minted by the caller and only its hash is stored.
 */
export interface PreSettingsVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
}

export interface PreSlice {
  preSettings: PreSettingsVersion[];
  prePacks: PrePack[];
  preNext: number;
}

export type PreAction =
  | { type: "pre-settings"; by: string; on: string; enabled: boolean }
  | { type: "pre-start"; joinerId: string; by: string; on: string;
    startDate: string; expiresOn: string; tokenHash: string;
    template: PackTemplate }
  | { type: "pre-upload"; id: string; kind: DocKind; fileName: string;
    on: string }
  | { type: "pre-verify"; id: string; kind: DocKind; by: string;
    on: string }
  | { type: "pre-reject"; id: string; kind: DocKind; by: string;
    on: string; reason: string }
  | { type: "pre-personal"; id: string; details: PersonalDetails;
    on: string }
  | { type: "pre-sign"; id: string; docId: string; on: string }
  | { type: "pre-remind"; id: string; by: string; on: string;
    note: string }
  | { type: "pre-revoke"; id: string; by: string; on: string }
  | { type: "pre-dayone"; id: string; by: string; on: string;
    template: PackTemplate };

export const PRE_INITIAL: PreSlice = { preSettings: [], prePacks: [],
  preNext: 1 };

export const packId = (n: number): string => `pp-${n}`;

/** Off unless a saved version switches it on. */
export const preEnabled = (s: Pick<PreSlice, "preSettings">): boolean =>
  s.preSettings.at(-1)?.enabled === true;

export const PRE_ROLES: readonly Role[] = ["hr", "gm"];

/**
 * Applies one action. A rejected step (an invalid transition) returns
 * the slice unchanged; the screen validates input before it dispatches,
 * so this is a guard, not the error message.
 */
export function reducePre<S extends PreSlice>(s: S, a: PreAction): S {
  const upd = (id: string, f: (p: PrePack) => PrePack): S => ({ ...s,
    prePacks: s.prePacks.map((p) => p.id === id ? f(p) : p) });
  try {
    switch (a.type) {
      case "pre-settings":
        return { ...s, preSettings: [...s.preSettings, { version:
          s.preSettings.length + 1, by: a.by, on: a.on,
          enabled: a.enabled }] };
      case "pre-start": {
        if (s.prePacks.some((p) => p.joinerId === a.joinerId
          && !p.revoked)) return s;
        const pack = newPack({ id: packId(s.preNext), joinerId: a.joinerId,
          startDate: a.startDate, expiresOn: a.expiresOn,
          tokenHash: a.tokenHash, template: a.template });
        return { ...s, prePacks: [...s.prePacks, pack],
          preNext: s.preNext + 1 };
      }
      case "pre-upload":
        return upd(a.id, (p) => uploadDoc(p, a.kind, a.fileName, a.on));
      case "pre-verify":
        return upd(a.id, (p) => verifyDoc(p, a.kind, a.by, a.on));
      case "pre-reject":
        return upd(a.id, (p) => rejectDoc(p, a.kind, a.by, a.on, a.reason));
      case "pre-personal":
        return upd(a.id, (p) => savePersonal(p, a.details));
      case "pre-sign":
        return upd(a.id, (p) => signDoc(p, a.docId));
      case "pre-remind":
        return upd(a.id, (p) => remind(p, a.by, a.on, a.note));
      case "pre-revoke":
        return upd(a.id, (p) => ({ ...p, revoked: true }));
      case "pre-dayone":
        return upd(a.id, (p) => createDayOne(p, a.template, a.by, a.on));
    }
  } catch {
    return s;
  }
}
