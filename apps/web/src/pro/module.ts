import { audit, defineModule, slice } from "../kernel/define";
import {
  PRO_INITIAL,
  type ProAction,
  type ProSlice,
  reducePro,
} from "../demo/pro-state";
import { AREAS as PRO_AREAS } from "../nav/areas/pro";
import { proAudit } from "../demo/pro-audit";
import { proNotes } from "./model";

declare module "../demo/state" {
  interface DemoState extends ProSlice {}
  interface ActionMap { pro: ProAction }
  interface SectionMap { pro: true }
}

export default defineModule({
  id: "pro",
  sections: ["pro"],
  slices: () => [
    slice<ProAction>({ id: "pro", initial: PRO_INITIAL,
      types: {
        "pro-answer": true, "pro-ask": true, "pro-decide": true,
        "pro-move": true, "pro-quote": true, "pro-say": true,
        "pro-seen": true, "pro-set": true, "pro-share": true,
        "pro-unanswer": true, "pro-undecide": true,
        "pro-unmove": true, "pro-unshare": true, "pro-fin-decide": true,
        "pro-fin-undecide": true, "pro-handoff": true, "pro-pay": true,
        "pro-unpay": true, "pro-unhandoff": true,
      },
      reduce: reducePro }),
  ],
  areas: () => [{ group: "pro", areas: PRO_AREAS }],
  audit: () => [
    audit<ProAction>({
      "pro-answer": true, "pro-ask": true, "pro-decide": true,
      "pro-move": true, "pro-quote": true, "pro-say": true, "pro-seen": true,
      "pro-set": true, "pro-share": true, "pro-unanswer": true,
      "pro-undecide": true, "pro-unmove": true, "pro-unshare": true,
      "pro-fin-decide": true, "pro-fin-undecide": true,
      "pro-handoff": true, "pro-pay": true, "pro-unpay": true,
      "pro-unhandoff": true,
    }, (a, c) =>
      proAudit(a, c.s, c.d, c.make, c.who)),
  ],
  tailNotes: () => [
    { id: "pro",
      provide: (d, s) => proNotes(d, s) },
  ],
});
