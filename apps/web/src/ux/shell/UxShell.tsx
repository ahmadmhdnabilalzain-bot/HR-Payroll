import type { Route } from "../../demo/route";
import { FocusMode } from "./FocusMode";
import { UndoDrawer } from "./UndoDrawer";

/**
 * The shell modes, mounted once in the shell (App.tsx), right after
 * the top bar: the focus tunnel's toggle and bar, the undo history
 * drawer. The context pill is docked in the top bar (TopBar).
 * Everything else in this folder is theirs.
 */
export function UxShell(p: { route: Route }) {
  return (
    <>
      <FocusMode route={p.route} />
      <UndoDrawer />
    </>
  );
}
