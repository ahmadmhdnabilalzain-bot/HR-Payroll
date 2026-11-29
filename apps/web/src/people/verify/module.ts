import { defineModule, slice } from "../../kernel/define";
import {
  VERIFY_INITIAL,
  type VerifyAction,
  type VerifySlice,
  reduceVerify,
} from "../../demo/verify-state";
import { AREAS as VERIFY_AREAS } from "../../nav/areas/verify";

declare module "../../demo/state" {
  interface DemoState extends VerifySlice {}
  interface ActionMap { verify: VerifyAction }
}

export default defineModule({
  id: "people-verify",
  slices: () => [
    slice<VerifyAction>({ id: "verify", initial: VERIFY_INITIAL,
      types: {
        "verify-intake": true, "verify-restore": true,
        "verify-unintake": true, "verify-withdraw": true,
      },
      reduce: reduceVerify }),
  ],
  areas: () => [{ group: "verify", areas: VERIFY_AREAS }],
});
