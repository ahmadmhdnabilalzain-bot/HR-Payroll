import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { internalAudit } from "./audit";
import {
  INTERNAL_INITIAL,
  reduceInternal,
  type InternalAction,
  type InternalSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends InternalSlice {}
  interface ActionMap { internaljobs: InternalAction }
  interface SectionMap { "internal-jobs": true }
}

const TYPES = { internaljobs: true } as const;

/**
 * The internal job board (LEDGER hiring extra `internal`): open positions
 * for current staff first, an "I am interested" that creates a candidate
 * on the pipeline, and HR's window and manager-notice settings. Off by
 * default; the screens are gated by the hiring extras switch.
 */
export default defineModule({
  id: "internaljobs",
  title: "Internal job board",
  sections: ["internal-jobs"],
  slices: () => [
    slice<InternalAction>({ id: "internaljobs", initial: INTERNAL_INITIAL,
      types: TYPES, reduce: reduceInternal }),
  ],
  areas: () => [{ group: "internaljobs", areas: AREAS }],
  audit: () => [audit<InternalAction>(TYPES, (a, c) =>
    internalAudit(a, c))],
});
