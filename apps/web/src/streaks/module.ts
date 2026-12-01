import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { streakAudit } from "./audit";
import {
  reduceStreaks,
  STREAK_INITIAL,
  type StreakAction,
  type StreakSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends StreakSlice {}
  interface ActionMap { streaks: StreakAction }
  interface SectionMap { streaks: true }
}

/**
 * Attendance streaks and badges (`#/streaks/setup`, `#/streaks/team`).
 * Both switches start off, so the default story shows nothing new. The
 * areas that list the setup and team pages in the navigation are kept in
 * areas.ts and are not registered here (see the verification note).
 */
export default defineModule({
  id: "streaks",
  title: "Attendance streaks and badges",
  sections: ["streaks"],
  slices: () => [
    slice<StreakAction>({ id: "streaks", initial: STREAK_INITIAL,
      types: { "streak-view": true, "streak-board": true },
      reduce: reduceStreaks }),
  ],
  areas: () => [{ group: "streaks", areas: AREAS }],
  audit: () => [streakAudit()],
});
