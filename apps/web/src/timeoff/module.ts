import { defineModule, slice } from "../kernel/define";
import {
  LEAVE_INITIAL,
  type LeaveAction,
  type LeaveSlice,
  reduceLeave,
} from "../demo/leave-state";
import { leaveNotes } from "./notes";

declare module "../demo/state" {
  interface DemoState extends LeaveSlice {}
  interface ActionMap { leave: LeaveAction }
}

export default defineModule({
  id: "timeoff",
  slices: () => [
    slice<LeaveAction>({ id: "leave", initial: LEAVE_INITIAL,
      types: {
        "request-leave": true, "restore-leave": true, "withdraw-leave": true,
      },
      reduce: reduceLeave }),
  ],
  notes: () => [
    { id: "timeoff", place: "main", provide: (d, s) => leaveNotes(d, s) },
  ],
});
