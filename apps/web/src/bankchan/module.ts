import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as BANKCHAN_AREAS } from "./areas";
import { bankChanAudit } from "./audit";
import {
  BANKCHAN_INITIAL,
  BANKCHAN_TYPES,
  reduceBankChan,
  type BankChanAction,
  type BankChanSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BankChanSlice {}
  interface ActionMap { bankchan: BankChanAction }
  interface SectionMap { bankchan: true }
}

const TYPES = Object.fromEntries(BANKCHAN_TYPES.map((t) => [t, true])) as
  Record<BankChanAction["type"], true>;

export default defineModule({
  id: "bankchan",
  title: "Bank channel",
  sections: ["bankchan"],
  slices: () => [
    slice<BankChanAction>({ id: "bankchan",
      initial: { bankChan: BANKCHAN_INITIAL }, types: TYPES,
      reduce: reduceBankChan }),
  ],
  areas: () => [{ group: "bankchan", areas: BANKCHAN_AREAS }],
  audit: () => [
    audit<BankChanAction>(TYPES, (a, c) => bankChanAudit(a, c)),
  ],
});
