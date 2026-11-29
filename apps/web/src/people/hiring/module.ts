import { defineModule, slice } from "../../kernel/define";
import {
  HIRING_INITIAL,
  type HiringAction,
  type HiringSlice,
  reduceHiringMoves,
} from "../../demo/hiring-state";
import { AREAS as HIRING_AREAS } from "../../nav/areas/hiring";
import { hiringNotes, hiringTasks } from "./model";

declare module "../../demo/state" {
  interface DemoState extends HiringSlice {}
  interface ActionMap { hiring: HiringAction }
}

export default defineModule({
  id: "people-hiring",
  slices: () => [
    slice<HiringAction>({ id: "hiring", initial: HIRING_INITIAL,
      types: {
        "budget-ask": true, "budget-ask-undo": true, "budget-decide": true,
        "budget-undecide": true, "hiring-draft-clear": true,
        "hiring-draft-save": true, "hiring-edit": true,
        "hiring-edit-undo": true, "hiring-message": true,
        "hiring-message-undo": true, "hiring-raise": true,
        "hiring-raise-undo": true, "hiring-step": true,
        "hiring-step-undo": true,
      },
      reduce: reduceHiringMoves }),
  ],
  areas: () => [{ group: "hiring", areas: HIRING_AREAS }],
  notes: () => [
    { id: "hiring", place: "main",
      provide: (d, s) => hiringNotes(d, s) },
  ],
  tasks: () => [
    { id: "hiring",
      provide: (d, s) => hiringTasks(d, s) },
  ],
});
