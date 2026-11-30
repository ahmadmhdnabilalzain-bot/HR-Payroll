import type { Command, Env } from "../../shell/commands";
import { parseHash } from "../../demo/route";
import { openUndoHistory, showPill, toggleFocus } from "./bus";
import { isTunnelPage } from "./focus";
import { sayIn } from "./words";

/**
 * The palette's entries for the shell modes (shell/commands.ts adds
 * them with one line): the undo history, the context pill, and, on the
 * pay run and final settlements, the focus tunnel.
 */
export function uxShellCommands(e: Pick<Env, "lang" | "state">): Command[] {
  const say = sayIn(e.lang);
  const out: Command[] = [
    { id: "ux-undo-history", group: "actions", label: say("undo.cmd"),
      hint: "", icon: "undo", keywords: "undo history roll back batch " +
        "revert steps take back",
      run: openUndoHistory },
    { id: "ux-pill", group: "actions", label: say("pill.cmd"), hint: "",
      icon: "info", keywords: "suggestions next steps pill help context",
      run: showPill },
  ];
  if (e.state.signedIn && isTunnelPage(parseHash(location.hash))) {
    out.push({ id: "ux-focus", group: "actions", label: say("focus.cmd"),
      hint: "", icon: "arrowEnd",
      keywords: "focus tunnel mode distraction hide menu leave",
      run: toggleFocus });
  }
  return out;
}
