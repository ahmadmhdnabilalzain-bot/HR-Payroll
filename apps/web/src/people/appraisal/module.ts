import { audit, defineModule, slice } from "../../kernel/define";
import {
  APPRAISAL_INITIAL,
  type AppraisalAction,
  type AppraisalSlice,
  reduceAppraisal,
} from "../../demo/appraisal-state";
import { AREAS as APPRAISALS_AREAS } from "../../nav/areas/appraisals";
import { appraisalAudit } from "../../demo/appraisal-audit";
import { appraisalNotes } from "./notices";

declare module "../../demo/state" {
  interface DemoState extends AppraisalSlice {}
  interface ActionMap { appraisal: AppraisalAction }
}

export default defineModule({
  id: "people-appraisal",
  slices: () => [
    slice<AppraisalAction>({ id: "appraisal", initial: APPRAISAL_INITIAL,
      types: {
        "appr-ack": true, "appr-ack-undo": true, "appr-auto": true,
        "appr-cycle-remove": true, "appr-cycle-save": true,
        "appr-lock": true, "appr-mgr-reopen": true, "appr-mgr-save": true,
        "appr-mgr-send": true, "appr-move": true, "appr-move-undo": true,
        "appr-note": true, "appr-note-undo": true, "appr-proposal": true,
        "appr-proposal-decline": true, "appr-proposal-undo": true,
        "appr-remind": true,
        "appr-remind-undo": true, "appr-self-reopen": true,
        "appr-self-save": true, "appr-self-send": true, "appr-signoff": true,
        "appr-signoff-undo": true, "appr-stage": true,
        "appr-stage-undo": true, "appr-unlock": true, "appr-weight": true,
      },
      reduce: reduceAppraisal }),
  ],
  areas: () => [{ group: "appraisals", areas: APPRAISALS_AREAS }],
  audit: () => [
    audit<AppraisalAction>({
      "appr-ack": true, "appr-ack-undo": true, "appr-auto": true,
      "appr-cycle-remove": true, "appr-cycle-save": true, "appr-lock": true,
      "appr-mgr-reopen": true, "appr-mgr-save": true, "appr-mgr-send": true,
      "appr-move": true, "appr-move-undo": true, "appr-note": true,
      "appr-note-undo": true, "appr-proposal": true,
      "appr-proposal-decline": true, "appr-proposal-undo": true,
      "appr-remind": true,
      "appr-remind-undo": true, "appr-self-reopen": true,
      "appr-self-save": true, "appr-self-send": true, "appr-signoff": true,
      "appr-signoff-undo": true, "appr-stage": true, "appr-stage-undo": true,
      "appr-unlock": true, "appr-weight": true,
    }, (a, c) =>
      appraisalAudit(a, c.s, c.d, c.make, c.who)),
    audit<{ type: "appr-reset" | "appr-reset-undo" |
      "appr-split" | "appr-split-undo" }>({
      "appr-reset": true, "appr-reset-undo": true, "appr-split": true,
      "appr-split-undo": true,
    }, (a, c) =>
      appraisalAudit(a as unknown as AppraisalAction, c.s,
        c.d, c.make, c.who)),
  ],
  notes: () => [
    { id: "appraisal", place: "main",
      provide: (d, s) => appraisalNotes(d, s) },
  ],
});
