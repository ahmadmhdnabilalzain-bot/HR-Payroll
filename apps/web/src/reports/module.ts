import { defineModule } from "../kernel/define";
import { AREAS as REPORTS_AREAS } from "../nav/areas/reports";

declare module "../demo/state" {
  interface SectionMap { reports: true }
}

export default defineModule({
  id: "reports",
  sections: ["reports"],
  areas: () => [{ group: "reports", areas: REPORTS_AREAS }],
});
