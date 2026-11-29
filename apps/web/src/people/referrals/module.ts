import { defineModule, slice } from "../../kernel/define";
import {
  REFERRAL_INITIAL,
  type ReferralAction,
  type ReferralSlice,
  reduceReferral,
} from "../../demo/referral-state";

declare module "../../demo/state" {
  interface DemoState extends ReferralSlice {}
  interface ActionMap { referral: ReferralAction }
}

export default defineModule({
  id: "people-referrals",
  slices: () => [
    slice<ReferralAction>({ id: "referral", initial: REFERRAL_INITIAL,
      types: {
        "ref-mark": true, "ref-unmark": true,
      },
      reduce: reduceReferral }),
  ],
});
