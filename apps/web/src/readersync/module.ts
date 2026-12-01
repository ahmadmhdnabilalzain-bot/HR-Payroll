import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { readerAudit } from "./audit";
import {
  READER_INITIAL,
  reduceReader,
  type ReaderAction,
  type ReaderSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ReaderSlice {}
  interface ActionMap { readersync: ReaderAction }
  interface SectionMap { readers: true }
}

/**
 * Live reader sync (Demo connector): the setup switch "Biometric
 * reader sync", one run of the Demo reader at a time (pull since the
 * cursor, repeats left out, person code to person, Dubai time to UTC),
 * the sync log with errors and a retry, and the IT health tile. Matched
 * punches are booked in the attendance register as "from reader"; the
 * rest wait on the devices match page. It owns the section
 * `#/readers`. Off and empty by default: the default story is
 * unchanged until someone switches it on.
 */
export default defineModule({
  id: "readersync",
  title: "Reader sync",
  sections: ["readers"],
  slices: () => [
    slice<ReaderAction>({ id: "readersync", initial: READER_INITIAL,
      types: { "rs-switch": true, "rs-run": true },
      reduce: reduceReader }),
  ],
  areas: () => [{ group: "readersync", areas: AREAS }],
  audit: () => [readerAudit()],
});
