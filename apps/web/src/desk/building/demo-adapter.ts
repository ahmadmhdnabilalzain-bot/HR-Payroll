import type { BuildingPort } from "./port";
import { SAMPLE_ZONES, sampleDays } from "./seed";

/** The demo adapter: fictional counts and kWh, labelled as a demo. */
export const demoBuilding = (asOf: string): BuildingPort => ({
  adapter: { id: "demo-building", demo: true, asOf },
  label: { en: "Demo adapter: sample building data",
    ar: "محوّل تجريبي: بيانات مبنى نموذجية" },
  zones: () => SAMPLE_ZONES,
  days: () => sampleDays(asOf),
});
