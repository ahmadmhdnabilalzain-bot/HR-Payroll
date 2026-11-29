import { defineModule, slice } from "../../kernel/define";
import {
  TEAM_INITIAL,
  type TeamAction,
  type TeamSlice,
  reduceTeam,
} from "../../demo/team-state";
import { AREAS as PEOPLE_TEAM_AREAS } from "../../nav/areas/people-team";
import { AREAS as PEOPLE_ORG_AREAS } from "../../nav/areas/people-org";

declare module "../../demo/state" {
  interface DemoState extends TeamSlice {}
  interface ActionMap { team: TeamAction }
}

export default defineModule({
  id: "people-team",
  slices: () => [
    slice<TeamAction>({ id: "team", initial: TEAM_INITIAL,
      types: {
        "team-probation-decide": true, "team-probation-send": true,
        "team-probation-undo": true, "team-probation-withdraw": true,
        "team-remind": true, "team-unremind": true,
      },
      reduce: reduceTeam }),
  ],
  areas: () => [
    { group: "people-team", areas: PEOPLE_TEAM_AREAS },
    { group: "people-org", areas: PEOPLE_ORG_AREAS },
  ],
});
