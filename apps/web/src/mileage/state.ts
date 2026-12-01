/**
 * The mileage slice (B6-4). The switch and the rate per kilometre are
 * versioned, newest last, and nothing is edited in place. Money is whole
 * fils as plain integers (JSON-safe). Every action carries its own date
 * and author; nothing here reads a clock.
 */
export interface MileageVersion {
  version: number;
  by: string;
  on: string;
  enabled: boolean;
  /** Rate per kilometre in whole fils. */
  perKmFils: number;
}

/** One mileage claim as sent: the working behind its figure. */
export interface MileageLine {
  askId: string;
  from: string;
  to: string;
  connector: string;
  computedKm: number;
  km: number;
  perKmFils: number;
  totalFils: number;
  rateVersion: number;
  flag: "distance-adjusted" | null;
  reason: string;
  by: string;
  on: string;
}

export interface MileageSlice {
  /** Newest last; the last entry is the setting in force. */
  mileageSettings: MileageVersion[];
  mileageLines: Record<string, MileageLine>;
}

export type MileageAction =
  | { type: "mileage-save"; by: string; on: string; enabled: boolean;
    perKmFils: number }
  | { type: "mileage-claim"; line: MileageLine };

export const MILEAGE_INITIAL: MileageSlice = { mileageSettings: [],
  mileageLines: {} };

/** The setting in force: OFF, with a rate of 0, until a version is saved. */
export const mileageOf = (s: Pick<MileageSlice, "mileageSettings">):
  { enabled: boolean; perKmFils: number; version: number } => {
  const v = s.mileageSettings.at(-1);
  return v === undefined ? { enabled: false, perKmFils: 0, version: 0 }
    : { enabled: v.enabled, perKmFils: v.perKmFils, version: v.version };
};

export function reduceMileage<S extends MileageSlice>(s: S,
  a: MileageAction): S {
  switch (a.type) {
    case "mileage-save":
      return { ...s, mileageSettings: [...s.mileageSettings, {
        version: s.mileageSettings.length + 1, by: a.by, on: a.on,
        enabled: a.enabled, perKmFils: a.perKmFils }] };
    case "mileage-claim":
      // A claim keeps its first record: a second one for it is ignored.
      if (s.mileageLines[a.line.askId] !== undefined) return s;
      return { ...s, mileageLines: { ...s.mileageLines,
        [a.line.askId]: { ...a.line } } };
  }
}
