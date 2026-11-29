import { defineModule, slice } from "../../kernel/define";
import {
  PRIVACY_INITIAL,
  type PrivacyAction,
  type PrivacySlice,
  reducePrivacy,
} from "./state";
import { AREAS as PRIVACY_AREAS } from "../../nav/areas/privacy";

declare module "../../demo/state" {
  interface DemoState extends PrivacySlice {}
  interface ActionMap { privacy: PrivacyAction }
}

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
  ],
  areas: () => [{ group: "privacy", areas: PRIVACY_AREAS }],
});
