import { defineModule, slice } from "../kernel/define";
import { AREAS } from "../nav/areas/mailmerge";
import { mailMergeAudit } from "./audit";
import {
  MM_INITIAL,
  reduceMailMerge,
  type MailMergeAction,
  type MailMergeSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends MailMergeSlice {}
  interface ActionMap { mailmerge: MailMergeAction }
  interface SectionMap { mailmerge: true }
}

/**
 * Mail merge and the letter library (LEDGER 24cv, gap 36): templates
 * with `{{fields}}`, a per-person preview, bulk generation into the
 * request store, and a library of sample templates with their signing
 * chains. It owns the section `#/mailmerge`; the letters it makes are
 * ordinary requests (asks-state), so signing is the existing chain.
 */
export default defineModule({
  id: "mailmerge",
  sections: ["mailmerge"],
  slices: () => [
    slice<MailMergeAction>({ id: "mailmerge", initial: MM_INITIAL,
      types: { "mm-template-save": true, "mm-batch": true },
      reduce: reduceMailMerge }),
  ],
  areas: () => [{ group: "mailmerge", areas: AREAS }],
  audit: () => [mailMergeAudit()],
});
