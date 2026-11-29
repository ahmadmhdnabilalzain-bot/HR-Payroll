import { audit, defineModule, slice } from "../kernel/define";
import {
  SHIFTS_INITIAL,
  type ShiftsAction,
  type ShiftsSlice,
  reduceShifts,
} from "../demo/shifts-state";
import { AREAS as SHIFTS_AREAS } from "../nav/areas/shifts";
import { shiftClaim, shiftGap, shiftSwap, shiftWarning } from "./resolve";
import { shiftNotes } from "./notes";

declare module "../demo/state" {
  interface DemoState extends ShiftsSlice {}
  interface ActionMap { shifts: ShiftsAction }
}
declare module "../item/href" {
  interface ItemKindMap { "shift-gap": true }
  interface ItemKindMap { "shift-warning": true }
  interface ItemKindMap { "shift-claim": true }
  interface ItemKindMap { "shift-swap": true }
}
declare module "../item/types" {
  interface FixMap {
    shift: { kind: "shift"; item: "shift-gap" | "shift-warning" |
      "shift-claim" | "shift-swap"; id: string };
  }
}

export default defineModule({
  id: "shifts",
  itemKinds: ["shift-gap", "shift-warning", "shift-claim", "shift-swap"],
  slices: () => [
    slice<ShiftsAction>({ id: "shifts", initial: SHIFTS_INITIAL,
      types: {
        "sh-do": true,
      },
      reduce: reduceShifts }),
  ],
  areas: () => [{ group: "shifts", areas: SHIFTS_AREAS }],
  resolvers: () => ({
    "shift-gap": shiftGap,
    "shift-warning": shiftWarning,
    "shift-claim": shiftClaim,
    "shift-swap": shiftSwap,
  }),
  audit: () => [
    audit<ShiftsAction>({
      "sh-do": true,
    }, (a, c) =>
      c.make(a.audit.action, "time", a.audit.subject,
        a.audit.summary.replace("{who}", c.who))),
  ],
  notes: () => [
    { id: "shifts", place: "main",
      provide: (d, s) => shiftNotes(d, s) },
  ],
});
