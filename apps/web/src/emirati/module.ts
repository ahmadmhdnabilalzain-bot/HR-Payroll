import { defineModule, slice } from "../kernel/define";
import { emiratiAudit } from "./audit";
import { emiratiTasks } from "./notes";
import {
  EMIRATI_INITIAL,
  type EmiratiAction,
  type EmiratiSlice,
  reduceEmirati,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends EmiratiSlice {}
  interface ActionMap { emirati: EmiratiAction }
}

/**
 * Emirati records (24bt): what the Emiratisation rules and Nafis need
 * per person and per company, recorded on top of the workforce data
 * without editing it. It adds one state slice, one audit writer and one
 * To-do provider (a contract or pay change of an Emirati employee, to
 * be reported to Nafis). Its pages are tabs of the workforce
 * intelligence section (`#/intel/...`), so it owns no route of its own.
 */
export default defineModule({
  id: "emirati",
  slices: () => [
    slice<EmiratiAction>({ id: "emirati", initial: EMIRATI_INITIAL,
      types: { emirati: true }, reduce: reduceEmirati }),
  ],
  audit: () => [emiratiAudit()],
  tasks: () => [{ id: "emirati",
    provide: (d, s) => emiratiTasks(d, s) }],
});
