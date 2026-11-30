import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { devAudit } from "./audit";
import { devNotes } from "./feeds";
import {
  DEV_INITIAL,
  reduceDevices,
  type DevAction,
  type DevSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DevSlice {}
  interface ActionMap { devices: DevAction }
  interface SectionMap { devices: true }
}

/**
 * Attendance devices: the registry of biometric, card and kiosk readers,
 * punch import (pasted lines or a file, read by one of the fictional
 * reader adapters in @payroll/time-client/devices, or the Demo device),
 * and matching each punch to a person. It owns the section `#/devices`.
 * It starts empty: no device and no punch, so nothing in the default
 * story changes until someone registers a device or imports punches.
 */
export default defineModule({
  id: "devices",
  title: "Attendance devices",
  sections: ["devices"],
  slices: () => [
    slice<DevAction>({ id: "devices", initial: DEV_INITIAL,
      types: { "dev-add": true, "dev-edit": true, "dev-status": true,
        "dev-import": true, "dev-match": true, "dev-decline": true,
        "dev-reopen": true },
      reduce: reduceDevices }),
  ],
  areas: () => [{ group: "devices", areas: AREAS }],
  audit: () => [devAudit()],
  notes: () => [{ id: "devices", place: "main",
    provide: (d, s) => devNotes(d, s) }],
});
