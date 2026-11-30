// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { meOf } from "../payrun/flow/view";
import { exitDocAudit } from "./audit";
import { ownDoc, waitingForMe } from "./access";
import { exitDocTasks } from "./work";
import { exitDocStart } from "./seed";
import {
  type ExitDocAction,
  type ExitDocSlice,
  reduceExitDoc,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ExitDocSlice {}
  interface ActionMap { exitdoc: ExitDocAction }
  interface SectionMap { exitdoc: true }
}

const TYPES = { "settle-doc-issue": true, "settle-doc-sign": true,
  "settle-doc-refuse": true, "settle-doc-withdraw": true,
  "settle-doc-undo": true, "exit-policy-set": true,
  "exit-notice-set": true } as const;

/**
 * Where the leaver reads and signs their own settlement document
 * (owner answer 24ck). The page is `#/exitdoc` with no id: it shows the
 * signed-in person's own live document and nobody else's, so there is
 * nothing in the address to change. The IT manager and the chairman's
 * board are turned away (no pay). HR's side stays a tab on `Pay > Exit`
 * and `Pay > Final settlements`.
 */
const AREAS: readonly Area[] = [
  { id: "me.settlement-doc", section: "me", group: "mine",
    label: { en: "Your settlement document",
      ar: "مستند تسوية مستحقاتك" },
    status: "live", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee"], route: { section: "exitdoc" },
    count: (c) => ownDoc(c.data, c.state) !== null &&
      waitingForMe(c.data, c.state) ? 1 : null,
    keywords: "settlement document sign end of service leaving exit " +
      "final pay gratuity leave cash cancellation resign" },
];

export default defineModule({
  id: "exitdocs",
  sections: ["exitdoc"],
  slices: () => [
    slice<ExitDocAction>({ id: "exitdocs", initial: exitDocStart(),
      types: TYPES, reduce: reduceExitDoc }),
  ],
  areas: () => [{ group: "exitdocs", areas: AREAS }],
  audit: () => [
    audit<ExitDocAction>(TYPES, (a, c) => exitDocAudit(a, c)),
  ],
  tasks: () => [
    { id: "exitdocs", provide: (d, s) => exitDocTasks(d, s, meOf(d, s)) },
  ],
});
