import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { XTRA_AREAS } from "./xtra/areas";
import { engageAudit } from "./audit";
import {
  ENGAGE_INITIAL,
  type EngageAction,
  type EngageSlice,
  reduceEngage,
} from "./state";
import { recognitionTile } from "./tile";
import { pointsAudit, pollAudit, xtraSwitchAudit } from "./xtra/audit";
import { pointsTile, pollsTile } from "./xtra/tiles";
import { XTRA_SWITCH_INITIAL, type XtraSwitchAction,
  type XtraSwitchSlice, reduceXtraSwitch } from "./xtra/state";
import { POLLS_INITIAL } from "./polls/types";
import { type PollAction, type PollsSlice, reducePoll } from "./polls/state";
import { POINTS_INITIAL } from "./points/seed";
import { type PointsAction, type PointsSlice, reducePoints }
  from "./points/state";
import type { PointsData } from "./points/types";
import type { PollsData } from "./polls/types";

declare module "../demo/state" {
  interface DemoState extends EngageSlice, XtraSwitchSlice, PollsSlice,
    PointsSlice {}
  interface ActionMap {
    engage: EngageAction;
    xtraswitch: XtraSwitchAction;
    xpolls: PollAction;
    xpoints: PointsAction;
  }
  interface SectionMap { engage: true }
  interface SectionMap { "engage-extras": true }
}

const TYPES = { "engage-survey": true, "engage-answer": true,
  "engage-kudo": true, "engage-hide": true, "engage-unhide": true } as const;

const XTRA_TYPES = { "xtra-switch": true, "xtra-switch-undo": true } as const;
const POLL_TYPES = { "poll-save": true, "poll-vote": true } as const;
const POINTS_TYPES = { "points-grant": true, "points-redeem": true,
  "points-redeem-decide": true, "points-report": true,
  "points-report-resolve": true, "reward-save": true } as const;

/**
 * Engagement: the survey builder with anonymous results under the shared
 * group-size rule, and the recognition wall (thanks between colleagues,
 * no cash value). Routes `#/engage/...` (EngageView.tsx); every step is
 * an action in state.ts with its audit line in audit.ts; the seed is in
 * seed.ts. The weekly pulse is untouched and stays in the intel module.
 */
export default defineModule({
  id: "engage",
  title: "Engagement: surveys and recognition",
  sections: ["engage", "engage-extras"],
  slices: () => [
    slice<EngageAction>({ id: "engage", initial: ENGAGE_INITIAL,
      types: TYPES, reduce: reduceEngage }),
    slice<XtraSwitchAction>({ id: "xtraswitch",
      initial: XTRA_SWITCH_INITIAL, types: XTRA_TYPES,
      reduce: reduceXtraSwitch }),
    slice<PollAction>({ id: "xpolls",
      initial: { xpolls: POLLS_INITIAL } satisfies { xpolls: PollsData },
      types: POLL_TYPES, reduce: reducePoll }),
    slice<PointsAction>({ id: "xpoints",
      initial: { xpoints: POINTS_INITIAL } satisfies
        { xpoints: PointsData },
      types: POINTS_TYPES, reduce: reducePoints }),
  ],
  areas: () => [{ group: "engage", areas: AREAS },
    { group: "xtra", areas: XTRA_AREAS }],
  audit: () => [audit<EngageAction>(TYPES, (a, c) => engageAudit(a, c)),
    audit<XtraSwitchAction>(XTRA_TYPES, (a, c) => xtraSwitchAudit(a, c)),
    audit<PollAction>(POLL_TYPES, (a, c) => pollAudit(a, c)),
    audit<PointsAction>(POINTS_TYPES, (a, c) => pointsAudit(a, c))],
  tiles: () => [{ id: "recognition", boards: ["hr", "gm", "manager"],
    provide: (d, s) => recognitionTile(d, s) },
  { id: "polls", boards: ["hr", "gm", "manager"],
    when: (_d, s) => s.xtraOn.polls,
    provide: (d, s) => pollsTile(d, s) },
  { id: "points", boards: ["hr", "gm", "manager"],
    when: (_d, s) => s.xtraOn.points,
    provide: (d, s) => pointsTile(d, s) }],
});
