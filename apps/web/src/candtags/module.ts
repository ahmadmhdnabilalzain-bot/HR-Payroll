import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { candTagAudit } from "./audit";
import {
  CANDTAG_INITIAL,
  CANDTAG_TYPES,
  reduceCandTags,
  type CandTagAction,
  type CandTagSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends CandTagSlice {}
  interface ActionMap { candtags: CandTagAction }
}

/**
 * Candidate tags and saved searches (hiring extra `tags`). Off by
 * default: the screen and the candidate's tag section show only while
 * the switch is on.
 */
export default defineModule({
  id: "candtags",
  title: "Candidate tags",
  slices: () => [
    slice<CandTagAction>({ id: "candtags", initial: CANDTAG_INITIAL,
      types: CANDTAG_TYPES, reduce: reduceCandTags }),
  ],
  areas: () => [{ group: "hireplus-tags", areas: AREAS }],
  audit: () => [audit<CandTagAction>(CANDTAG_TYPES, (a, c) =>
    candTagAudit(a, c))],
});
