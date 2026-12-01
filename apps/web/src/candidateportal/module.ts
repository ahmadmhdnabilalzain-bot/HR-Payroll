import { defineModule, slice } from "../kernel/define";
import { candLinkAudit } from "./audit";
import { candSwitchAudit } from "./switch";
import { CAND_INITIAL, type CandAction, type CandSlice,
  reduceCand } from "./state";

declare module "../demo/state" {
  interface DemoState extends CandSlice {}
  interface ActionMap { candidate: CandAction }
  interface SectionMap { candidate: true }
}

/** Candidate portal (B3-P2). Off by default; its link pages open
 * outside the shell (see App.tsx). */
export default defineModule({
  id: "candidateportal",
  sections: ["candidate"],
  slices: () => [
    slice<CandAction>({ id: "candidate", initial: CAND_INITIAL,
      types: { "cand-settings": true, "cand-link": true,
        "cand-sync": true, "cand-stop": true, "cand-ask": true,
        "cand-upload": true, "cand-offer": true },
      reduce: reduceCand }),
  ],
  audit: () => [candSwitchAudit(), candLinkAudit()],
});
