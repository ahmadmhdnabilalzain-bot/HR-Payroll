import {
  checkItem,
  hasLive,
  isOpen,
  type CatalogueEntry,
  type CatalogueInput,
} from "./catalogue";
import {
  decide,
  requestBenefit,
  type BenefitRecord,
} from "./model";
import {
  BEN_SWITCH_INITIAL,
  type BenSwitchAction,
  type BenSwitchSlice,
  reduceBenSwitch,
} from "./switch";

/** The benefits slice: the switch, the catalogue and the records. */
export interface BenSlice extends BenSwitchSlice {
  benItems: CatalogueEntry[];
  benRecords: BenefitRecord[];
}

/** The writes. Names travel in the action so the audit line needs no
 * lookup; amounts never do. */
export type BenWriteAction =
  | { type: "ben-item-add"; item: CatalogueInput; by: string; on: string }
  | { type: "ben-item-edit"; id: string; item: CatalogueInput; by: string;
    on: string }
  | { type: "ben-item-end"; id: string; name: string; by: string;
    on: string }
  | { type: "ben-request"; itemId: string; benefitName: string;
    employeeId: string; personName: string; grade: number; by: string;
    on: string }
  | { type: "ben-decide"; recordId: string;
    outcome: "signed-off" | "declined"; benefitName: string;
    personName: string; by: string; on: string }
  | { type: "ben-end-record"; recordId: string; benefitName: string;
    personName: string; by: string; on: string };

export type BenAction = BenSwitchAction | BenWriteAction;

export const BEN_INITIAL: BenSlice = { ...BEN_SWITCH_INITIAL,
  benItems: [], benRecords: [] };

/** Every action type this slice takes. */
export const BEN_TYPES: Record<BenAction["type"], true> = {
  "ben-settings": true, "ben-item-add": true, "ben-item-edit": true,
  "ben-item-end": true, "ben-request": true, "ben-decide": true,
  "ben-end-record": true,
};

function setRecord<S extends BenSlice>(s: S, id: string,
  f: (r: BenefitRecord) => BenefitRecord): S {
  return { ...s, benRecords: s.benRecords.map((r) => r.id === id
    ? f(r) : r) };
}

/**
 * Applies one action. A rejected step (a bad line, a duplicate request,
 * a decision on a settled request) returns the slice unchanged. The
 * caller passes every date; nothing here reads a clock.
 */
export function reduceBen<S extends BenSlice>(s: S, a: BenAction): S {
  if (a.type === "ben-settings") return reduceBenSwitch(s, a);
  try {
    switch (a.type) {
      case "ben-item-add": {
        if (checkItem(a.item) !== null) return s;
        const id = `bi-${s.benItems.length + 1}`;
        return { ...s, benItems: [...s.benItems, { ...a.item, id,
          code: id }] };
      }
      case "ben-item-edit": {
        if (checkItem(a.item) !== null) return s;
        return { ...s, benItems: s.benItems.map((i) => i.id === a.id
          ? { ...a.item, id: i.id, code: i.code } : i) };
      }
      case "ben-item-end":
        return { ...s, benItems: s.benItems.map((i) => i.id === a.id
          ? { ...i, endsOn: a.on < i.startsOn ? i.startsOn : a.on } : i) };
      case "ben-request": {
        const item = s.benItems.find((i) => i.id === a.itemId);
        if (item === undefined || !isOpen(item, a.on)) return s;
        if (hasLive(s.benRecords, a.employeeId, item.code)) return s;
        const start = a.on > item.startsOn ? a.on : item.startsOn;
        const rec = requestBenefit(item, { id: `br-${s.benRecords.length
          + 1}`, employeeId: a.employeeId, grade: a.grade, start,
        end: item.endsOn, on: a.on });
        return { ...s, benRecords: [...s.benRecords, rec] };
      }
      case "ben-decide":
        return setRecord(s, a.recordId, (r) => decide(r, a.outcome, a.by,
          a.on));
      case "ben-end-record":
        return setRecord(s, a.recordId, (r) => {
          if (r.status !== "signed-off" || a.on < r.start) {
            throw new Error("cannot end this benefit");
          }
          return { ...r, status: "ended", end: a.on };
        });
    }
  } catch {
    return s;
  }
}
