/**
 * How the person menu and the palette ask the shell modes to act,
 * without importing them (the same idea as shell/commandBus.ts).
 */
export const OPEN_UNDO = "mubinflow:open-undo-history";
export const TOGGLE_FOCUS = "mubinflow:toggle-focus";
export const SHOW_PILL = "mubinflow:show-pill";

export const openUndoHistory = (): void => {
  dispatchEvent(new Event(OPEN_UNDO));
};
export const toggleFocus = (): void => {
  dispatchEvent(new Event(TOGGLE_FOCUS));
};
export const showPill = (): void => {
  dispatchEvent(new Event(SHOW_PILL));
};
