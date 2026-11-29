import { defineModule, slice } from "../kernel/define";
import {
  ASKS_INITIAL,
  type AsksAction,
  type AsksSlice,
  reduceAsks,
} from "../demo/asks-state";
import { AREAS as ASKS_AREAS } from "../nav/areas/asks";
import { askNotes, askTasks } from "./model";

declare module "../demo/state" {
  interface DemoState extends AsksSlice {}
  interface ActionMap { asks: AsksAction }
}

export default defineModule({
  id: "asks",
  slices: () => [
    slice<AsksAction>({ id: "asks", initial: ASKS_INITIAL,
      types: {
        "ask-mark": true, "ask-new": true, "ask-print": true,
        "ask-unmark": true, "signing-edit": true, "signing-undo": true,
        "template-save": true, "template-undo": true,
      },
      reduce: reduceAsks }),
  ],
  areas: () => [{ group: "asks", areas: ASKS_AREAS }],
  notes: () => [
    { id: "asks", place: "main",
      provide: (d, s) => askNotes(d, s) },
  ],
  tasks: () => [
    { id: "asks",
      provide: (d, s) => askTasks(d, s) },
  ],
});
