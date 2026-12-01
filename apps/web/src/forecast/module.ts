import { defineModule } from "../kernel/define";
import { AREAS } from "./areas";

declare module "../demo/state" {
  interface SectionMap { forecast: true }
}

/**
 * Revenue forecast: the sales pipeline and project hours at their rates,
 * by month, in three views (best, expected, worst), each figure with its
 * working. Read only: it owns no state and no action, and nothing here
 * books revenue, makes a sale or touches the ledger, an invoice or a CRM
 * record. OFF by default: its Setup switch (feature-switch) turns it on.
 * It owns the section `#/forecast`.
 */
export default defineModule({
  id: "forecast",
  title: "Revenue forecast",
  sections: ["forecast"],
  areas: () => [{ group: "forecast", areas: AREAS }],
});
