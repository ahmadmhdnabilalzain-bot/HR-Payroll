import { audit, type AuditDef } from "../kernel/define";
import { maySwitch, type StreakAction } from "./state";

/**
 * One audit line for each switch change, written by the person who
 * made it. A press that changes nothing, or one a role may not make,
 * writes no line. The line names the setting only, never a figure.
 */
export const streakAudit = (): AuditDef =>
  audit<StreakAction>({ "streak-view": true, "streak-board": true },
    (a, c) => {
      if (!maySwitch(c.s)) return null;
      const was = a.type === "streak-view" ? c.s.streakOn : c.s.boardOn;
      if (was === a.on) return null;
      const state = a.on ? "on" : "off";
      if (a.type === "streak-view") {
        return c.make("setup.streak-switch", "setup",
          { kind: "setting", id: "streak-switch",
            label: "Attendance streaks and badges" },
          `${c.who} switched attendance streaks and badges ${state}.`);
      }
      return c.make("setup.streak-board", "setup",
        { kind: "setting", id: "streak-board",
          label: "Team leaderboard" },
        `${c.who} switched the team leaderboard ${state}.`);
    });
