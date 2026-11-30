import type { WorkTrackerPort } from "./port";
import { SAMPLE_ITEMS } from "./seed";

/**
 * The demo adapter: the fictional sample items, labelled on screen as a
 * demo adapter. It reads nothing from outside and keeps no state.
 */
export const demoTracker = (asOf: string): WorkTrackerPort => ({
  adapter: { id: "demo-tracker", demo: true, asOf },
  label: { en: "Demo adapter: two sample trackers",
    ar: "محوّل تجريبي: متتبّعان نموذجيان" },
  items: () => SAMPLE_ITEMS,
});
