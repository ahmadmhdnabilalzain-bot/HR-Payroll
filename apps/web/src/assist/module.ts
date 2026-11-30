import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as ASSIST_AREAS } from "../nav/areas/assist";
import {
  ASSIST_INITIAL,
  type AssistAction,
  type AssistSlice,
  reduceAssist,
} from "./assist-state";
import { assistAudit } from "./audit";

declare module "../demo/state" {
  interface DemoState extends AssistSlice {}
  interface ActionMap { assist: AssistAction }
  interface SectionMap { assist: true }
}

/**
 * The Assistant (documented rules over the person's own records) and
 * the receipt scanner. Where to look: rules.ts (the rule table),
 * respond.ts (a question to an outcome), receipt/parse.ts (text to a
 * draft claim), AssistView.tsx (the three pages).
 */
export default defineModule({
  id: "assist",
  sections: ["assist"],
  slices: () => [
    slice<AssistAction>({ id: "assist", initial: ASSIST_INITIAL,
      types: { "assist-log": true, "assist-ai-settings": true },
      reduce: reduceAssist }),
  ],
  areas: () => [{ group: "assist", areas: ASSIST_AREAS }],
  audit: () => [
    audit<AssistAction>({ "assist-log": true,
      "assist-ai-settings": true }, (a, c) =>
      assistAudit(a, c.make, c.who)),
  ],
});
