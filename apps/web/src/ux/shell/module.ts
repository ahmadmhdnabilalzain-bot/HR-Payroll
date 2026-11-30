// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import {
  reduceUxShell,
  UXSHELL_ACTIONS,
  UXSHELL_INITIAL,
  type UxShellAction,
  type UxShellSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends UxShellSlice {}
  interface ActionMap { uxshell: UxShellAction }
}

const TYPES = Object.fromEntries(UXSHELL_ACTIONS.map((t) => [t, true])) as
  Record<UxShellAction["type"], true>;

/**
 * Shell modes (LEDGER 24n; UI program U18, U21, U29): the focus
 * tunnel, the natural-language undo history and the context pill.
 * Only the pill's dismissed choice is state; it is a display choice,
 * so it writes no audit line (an undo it triggers writes its own).
 */
export default defineModule({
  id: "uxshell",
  slices: () => [
    slice<UxShellAction>({ id: "uxshell", initial: UXSHELL_INITIAL,
      types: TYPES, reduce: reduceUxShell }),
  ],
  audit: () => [audit<UxShellAction>(TYPES, () => null)],
});
