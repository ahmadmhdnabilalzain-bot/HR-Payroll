import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { hideKudos, kudosFeed, postKudos } from "../talent/kudos";
import {
  listVersions,
  myAcknowledgementsDue,
  policyAckOverview,
} from "../talent/policy-ack";

/** Plan 10 Task 8: policy acknowledgement tracking and kudos. */
export function registerTalentPolicyRoutes(app: App, deps: AppDeps) {
  register(app, deps, "listLibraryVersions", listVersions);
  register(app, deps, "getPolicyAckOverview", policyAckOverview);
  register(app, deps, "listMyAcknowledgementsDue", myAcknowledgementsDue);
  register(app, deps, "listKudos", kudosFeed);
  register(app, deps, "postKudos", postKudos);
  register(app, deps, "hideKudos", hideKudos);
}
