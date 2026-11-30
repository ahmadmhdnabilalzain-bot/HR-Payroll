import { audit, defineModule, slice } from "../../kernel/define";
import {
  PRIVACY_INITIAL,
  type PrivacyAction,
  type PrivacySlice,
  reducePrivacy,
} from "./state";
import {
  REMOVAL_INITIAL,
  reduceRemoval,
  type RemovalAction,
  type RemovalSlice,
} from "./removal";
import { removalAudit } from "./removal-audit";
import { removalDefault } from "./policy";
import { AREAS as PRIVACY_AREAS } from "../../nav/areas/privacy";

declare module "../../demo/state" {
  interface DemoState extends PrivacySlice, RemovalSlice {}
  interface ActionMap {
    privacy: PrivacyAction;
    privacyRemoval: RemovalAction;
  }
}

const REMOVAL_TYPES = { removal: true } as const;

export default defineModule({
  id: "setup-privacy",
  slices: () => [
    slice<PrivacyAction>({ id: "privacy", initial: PRIVACY_INITIAL,
      types: {
        "dsr-decide": true, "dsr-undo": true, "privacy-edit": true,
        "privacy-undo": true, "retention-sign": true,
        "retention-unsign": true,
      },
      reduce: reducePrivacy }),
    // Removal on request (24dc): its own log, off by default.
    slice<RemovalAction>({ id: "privacy-removal", initial: REMOVAL_INITIAL,
      types: REMOVAL_TYPES,
      reduce: (s, a) => reduceRemoval(s, a, removalDefault()) }),
  ],
  areas: () => [{ group: "privacy", areas: PRIVACY_AREAS }],
  audit: () => [audit<RemovalAction>(REMOVAL_TYPES,
    (a, c) => removalAudit(a, c))],
});
