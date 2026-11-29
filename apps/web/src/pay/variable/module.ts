import { defineModule, slice } from "../../kernel/define";
import {
  BONUS_INITIAL,
  type BonusAction,
  type BonusSlice,
  reduceBonus,
} from "../../demo/bonus-state";
import {
  COMMISSION_INITIAL,
  type CommissionAction,
  type CommissionSlice,
  reduceCommission,
} from "../../demo/commission-state";
import { AREAS as PAY_VARIABLE_AREAS } from "../../nav/areas/pay-variable";

declare module "../../demo/state" {
  interface DemoState extends BonusSlice, CommissionSlice {}
  interface ActionMap { bonus: BonusAction }
  interface ActionMap { commission: CommissionAction }
}

export default defineModule({
  id: "pay-variable",
  slices: () => [
    slice<BonusAction>({ id: "bonus", initial: BONUS_INITIAL,
      types: {
        "bonus-decide": true, "bonus-new": true, "bonus-remove": true,
        "bonus-send": true, "bonus-undecide": true, "bonus-unsend": true,
      },
      reduce: reduceBonus }),
    slice<CommissionAction>({ id: "commission", initial: COMMISSION_INITIAL,
      types: {
        "commission-decide": true, "commission-prepare": true,
        "commission-undecide": true, "commission-unprepare": true,
      },
      reduce: reduceCommission }),
  ],
  areas: () => [{ group: "pay-variable", areas: PAY_VARIABLE_AREAS }],
});
