import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { ptermsAudit } from "./audit";
import { ptermsNotes, ptermsTasks } from "./feeds";
import {
  PT_TYPES,
  PTERMS_INITIAL,
  type PtermsAction,
  type PtermsSlice,
  reducePterms,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PtermsSlice {}
  interface ActionMap { peopleterms: PtermsAction }
  interface SectionMap { pterms: true }
}

/**
 * Employee terms, pay terms and categories (PEO-004, PEO-028). Terms
 * and pay terms are held per person in effective-dated versions; HR
 * proposes a change, the General manager signs it off (or declines),
 * and only then is it in force. The company payroll policy defaults are
 * versioned the same way. Categories, with contingent staff, are a
 * company list with flags and an assignment per person. All of it is
 * stored in this module's slice; nothing else reads it, so no headcount
 * or headline figure elsewhere moves. It owns the section `#/pterms`.
 */
export default defineModule({
  id: "peopleterms",
  title: "Terms, pay terms and categories",
  sections: ["pterms"],
  slices: () => [
    slice<PtermsAction>({ id: "peopleterms", initial: PTERMS_INITIAL,
      types: PT_TYPES, reduce: reducePterms }),
  ],
  areas: () => [{ group: "peopleterms", areas: AREAS }],
  audit: () => [ptermsAudit()],
  notes: () => [{ id: "peopleterms", place: "main",
    provide: (d, s) => ptermsNotes(d, s) }],
  tasks: () => [{ id: "peopleterms",
    provide: (d, s) => ptermsTasks(d, s) }],
});
