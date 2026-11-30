import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { docGapsAudit } from "./audit";
import { docGapsNotes, docGapsTasks } from "./feeds";
import {
  DOCGAPS_INITIAL,
  reduceDocGaps,
  type DocGapsAction,
  type DocGapsSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DocGapsSlice {}
  interface ActionMap { docgaps: DocGapsAction }
  interface SectionMap { docgaps: true }
}

/**
 * Missing mandatory documents (DOC-022): the company's own rules say
 * which kinds of document each person must hold (for everyone, one
 * grade or one job role); the list of who lacks what, reminders and
 * waivers HR signs. On for every company; the rule table starts
 * empty, so nothing is flagged. It owns the section `#/docgaps`.
 */
export default defineModule({
  id: "docgaps",
  title: "Missing documents",
  sections: ["docgaps"],
  slices: () => [
    slice<DocGapsAction>({ id: "docgaps", initial: DOCGAPS_INITIAL,
      types: { "dg-starter": true, "dg-rule-add": true,
        "dg-rule-edit": true, "dg-rule-active": true, "dg-remind": true,
        "dg-waive": true, "dg-unwaive": true },
      reduce: reduceDocGaps }),
  ],
  areas: () => [{ group: "docgaps", areas: AREAS }],
  audit: () => [docGapsAudit()],
  notes: () => [{ id: "docgaps", place: "main",
    provide: (d, s) => docGapsNotes(d, s) }],
  tasks: () => [{ id: "docgaps",
    provide: (d, s) => docGapsTasks(d, s) }],
});
