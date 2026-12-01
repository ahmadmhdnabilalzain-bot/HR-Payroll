import { audit, defineModule, slice } from "../kernel/define";
import {
  CLOCK_INITIAL,
  type ClockAction,
  type ClockSlice,
  reduceClock,
} from "../demo/clock-state";
import { AREAS as CLOCK_AREAS } from "../nav/areas/clock";
import { clockAlert } from "./item";
import { clockAudit } from "../demo/clock-audit";

declare module "../demo/state" {
  interface DemoState extends ClockSlice {}
  interface ActionMap { clock: ClockAction }
}
declare module "../item/href" {
  interface ItemKindMap { "clock-alert": true }
}

export default defineModule({
  id: "clock",
  itemKinds: ["clock-alert"],
  slices: () => [
    slice<ClockAction>({ id: "clock", initial: CLOCK_INITIAL,
      types: {
        "clock-consent": true, "clock-consent-withdraw": true,
        "clock-event": true, "clock-now": true, "clock-online": true,
        "clock-pause": true, "clock-photo-view": true, "clock-resume": true,
        "clock-setting": true, "clock-undo": true,
        "geo-switch": true, "geo-rule": true, "geo-demo-fix": true,
        "geo-refuse": true,
        "geo-override": true,
      },
      reduce: reduceClock }),
  ],
  areas: () => [{ group: "clock", areas: CLOCK_AREAS }],
  resolvers: () => ({
    "clock-alert": clockAlert,
  }),
  audit: () => [
    audit<Extract<ClockAction, { type: "clock-consent" |
      "clock-consent-withdraw" | "clock-event" |
      "clock-undo" | "clock-setting" | "clock-photo-view" |
      "clock-pause" | "clock-resume" | "geo-switch" | "geo-refuse" |
      "geo-rule" |
      "geo-demo-fix" | "geo-override" }>>({
      "clock-consent": true, "clock-consent-withdraw": true,
      "clock-event": true, "clock-undo": true, "clock-setting": true,
      "clock-photo-view": true, "clock-pause": true, "clock-resume": true,
      "geo-switch": true, "geo-refuse": true, "geo-rule": true,
      "geo-demo-fix": true, "geo-override": true,
    }, (a, c) =>
      clockAudit(a, c.s, c.d, c.make, c.who)),
  ],
});
