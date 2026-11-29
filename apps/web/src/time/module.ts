import { defineModule, slice } from "../kernel/define";
import {
  TIME_INITIAL,
  type TimeAction,
  type TimeSlice,
  reduceTime,
} from "../demo/time-state";
import { AREAS as TIME_AREAS } from "../nav/areas/time";

declare module "../demo/state" {
  interface DemoState extends TimeSlice {}
  interface ActionMap { time: TimeAction }
  interface SectionMap { "time-off": true }
}

export default defineModule({
  id: "time",
  sections: ["time-off"],
  slices: () => [
    slice<TimeAction>({ id: "time", initial: TIME_INITIAL,
      types: {
        "punch-match": true, "punch-unmatch": true, "time-decide": true,
        "time-undo": true,
      },
      reduce: reduceTime }),
  ],
  areas: () => [{ group: "time", areas: TIME_AREAS }],
});
