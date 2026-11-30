import type { Route } from "../../demo/route";
import { ContextPill } from "./ContextPill";
import { FocusMode } from "./FocusMode";
import { UndoDrawer } from "./UndoDrawer";

/**
 * The shell modes, mounted once in the shell (App.tsx), right after
 * the top bar: the focus tunnel's toggle and bar, the context pill and
 * the undo history drawer. Everything else in this folder is theirs.
 */
export function UxShell(p: { route: Route }) {
  return (
    <>
      <FocusMode route={p.route} />
      <ContextPill route={p.route} />
      <UndoDrawer />
    </>
  );
}
