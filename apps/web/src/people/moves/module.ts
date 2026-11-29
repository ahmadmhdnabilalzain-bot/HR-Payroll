import { defineModule, slice } from "../../kernel/define";
import {
  MOVES_INITIAL,
  type MovesAction,
  type MovesSlice,
  reduceMoves,
} from "../../demo/moves-state";
import { AREAS as PEOPLE_MOVES_AREAS } from "../../nav/areas/people-moves";

declare module "../../demo/state" {
  interface DemoState extends MovesSlice {}
  interface ActionMap { moves: MovesAction }
}

export default defineModule({
  id: "people-moves",
  slices: () => [
    slice<MovesAction>({ id: "moves", initial: MOVES_INITIAL,
      types: {
        "ending-new": true, "ending-undo": true, "move-step": true,
        "move-undo": true, "staff-move-new": true, "staff-move-undo": true,
      },
      reduce: reduceMoves }),
  ],
  areas: () => [{ group: "people-moves", areas: PEOPLE_MOVES_AREAS }],
});
