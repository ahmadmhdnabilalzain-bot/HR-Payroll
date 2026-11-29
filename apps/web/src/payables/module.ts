import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as PAYABLES_AREAS } from "./areas";
import { payablesAudit } from "./audit";
import type { PayablesSlice } from "./model";
import { PAYABLES_INITIAL } from "./model";
import {
  PAYABLES_TYPES,
  reducePayables,
  type PayablesAction,
} from "./state";
import { payablesNotes, payablesTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends PayablesSlice {}
  interface ActionMap { payables: PayablesAction }
  interface SectionMap { payables: true }
}

const TYPES = Object.fromEntries(PAYABLES_TYPES.map((t) => [t, true])) as
  Record<PayablesAction["type"], true>;

export default defineModule({
  id: "payables",
  title: "Supplier payables",
  sections: ["payables"],
  slices: () => [
    slice<PayablesAction>({ id: "payables",
      initial: { payables: PAYABLES_INITIAL }, types: TYPES,
      reduce: reducePayables }),
  ],
  areas: () => [{ group: "payables", areas: PAYABLES_AREAS }],
  audit: () => [
    audit<PayablesAction>(TYPES, (a, c) => payablesAudit(a, c)),
  ],
  notes: () => [
    { id: "payables", place: "main",
      provide: (d, s) => payablesNotes(d, s) },
  ],
  tasks: () => [
    { id: "payables", provide: (d, s) => payablesTasks(d, s) },
  ],
});
