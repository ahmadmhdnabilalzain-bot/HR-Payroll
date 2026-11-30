import { defineModule } from "../kernel/define";
import { AREAS as REVIEW_AREAS } from "../nav/areas/security-review";

declare module "../demo/state" {
  interface SectionMap { "security-review": true }
}

/**
 * SEC-020: the in-house security review and the mapping of common bank
 * requirement areas to what the product does. Read-only: no state
 * slice, no audit line (nothing is changed; the CSV is the page's own
 * static data). It is not a certification.
 */
export default defineModule({
  id: "security-review",
  sections: ["security-review"],
  areas: () => [{ group: "security-review", areas: REVIEW_AREAS }],
});
