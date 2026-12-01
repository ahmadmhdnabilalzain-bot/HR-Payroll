import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { fileDropAudit } from "./audit";
import {
  FILEDROP_INITIAL,
  reduceFileDrop,
  type FileDropAction,
  type FileDropSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends FileDropSlice {}
  interface ActionMap { filedrop: FileDropAction }
  interface SectionMap { filedrop: true }
}

const TYPES = { filedrop: true } as const;

/**
 * Reports by SFTP (demo only): destinations, a schedule for each of the
 * three fixed reports (off by default) and the delivery log with an
 * outbox. Its pages are `#/filedrop/...`, behind the Finance features
 * switch (FinGate, feature "filedrop"). Nothing leaves the demo.
 */
export default defineModule({
  id: "filedrop",
  title: "Reports by SFTP",
  sections: ["filedrop"],
  slices: () => [
    slice<FileDropAction>({ id: "filedrop", initial: FILEDROP_INITIAL,
      types: TYPES, reduce: reduceFileDrop }),
  ],
  areas: () => [{ group: "filedrop", areas: AREAS }],
  audit: () => [audit<FileDropAction>(TYPES, (a, c) =>
    fileDropAudit(a, c))],
});
