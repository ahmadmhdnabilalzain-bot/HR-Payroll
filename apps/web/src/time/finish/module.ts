import { defineModule, slice } from "../../kernel/define";
import {
  FINISH_INITIAL,
  type FinishAction,
  type FinishSlice,
  reduceFinish,
} from "../../demo/finish-state";
import { AREAS as TIME_FINISH_AREAS } from "../../nav/areas/time-finish";

declare module "../../demo/state" {
  interface DemoState extends FinishSlice {}
  interface ActionMap { finish: FinishAction }
}

export default defineModule({
  id: "time-finish",
  slices: () => [
    slice<FinishAction>({ id: "finish", initial: FINISH_INITIAL,
      types: {
        "finish-grant": true, "finish-grant-restore": true,
        "finish-grant-withdraw": true, "finish-incident": true,
        "finish-incident-restore": true, "finish-incident-withdraw": true,
      },
      reduce: reduceFinish }),
  ],
  areas: () => [{ group: "time-finish", areas: TIME_FINISH_AREAS }],
});
