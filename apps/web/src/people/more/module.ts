import { defineModule, slice } from "../../kernel/define";
import {
  MORE_INITIAL,
  type MoreAction,
  type MoreSlice,
  reduceMore,
} from "../../demo/more-state";
import { moreNotes, moreTasks } from "./session";

declare module "../../demo/state" {
  interface DemoState extends MoreSlice {}
  interface ActionMap { more: MoreAction }
}

export default defineModule({
  id: "people-more",
  slices: () => [
    slice<MoreAction>({ id: "more", initial: MORE_INITIAL,
      types: {
        "more-claim": true, "more-claim-restore": true,
        "more-claim-withdraw": true, "more-cover": true,
        "more-cover-restore": true, "more-cover-withdraw": true,
        "more-fix": true, "more-fix-restore": true,
        "more-fix-withdraw": true, "more-hire": true,
        "more-hire-restore": true, "more-hire-withdraw": true,
      },
      reduce: reduceMore }),
  ],
  notes: () => [
    { id: "people-more", place: "main",
      provide: (d, s) => moreNotes(d, s) },
  ],
  tasks: () => [
    { id: "people-more", provide: (d, s) => moreTasks(d, s) },
  ],
});
