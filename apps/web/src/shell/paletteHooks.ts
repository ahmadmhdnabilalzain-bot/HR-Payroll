import { useEffect } from "react";
import { OPEN_COMMAND, type CommandMode } from "./commandBus";

/*
 * The palette's two openers, kept apart from the palette itself: the
 * shell listens for them from the first load, while the palette code
 * (its screens, actions and search) loads on the first open.
 */

/** Opens on Cmd/Ctrl+K anywhere, and on "/" when not typing. */
export function usePaletteHotkeys(open: () => void): void {
  useEffect(() => {
    const on = (e: KeyboardEvent): void => {
      const typing = e.target instanceof HTMLElement &&
        (e.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      const k = e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey);
      if (k || (e.key === "/" && !typing)) {
        e.preventDefault();
        open();
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [open]);
}

/** Opens when a page asks (AskField, EverydayTiles' Ask, the tab "+"). */
export function usePaletteRequests(open: (mode: CommandMode) => void)
  : void {
  useEffect(() => {
    const on = (e: Event): void => {
      const m = (e as CustomEvent<CommandMode>).detail;
      open(m === "ask" || m === "tab" ? m : "go");
    };
    addEventListener(OPEN_COMMAND, on);
    return () => removeEventListener(OPEN_COMMAND, on);
  }, [open]);
}
