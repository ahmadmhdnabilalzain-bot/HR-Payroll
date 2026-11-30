/**
 * How a page asks the shell to open the command surface (it lives in
 * App): `openCommand("ask")` opens it ready for a question (the "?"
 * scope), `openCommand("tab")` opens it so a pick opens in a new tab.
 * Pages never import the palette itself.
 */
export type CommandMode = "go" | "ask" | "tab";

export const OPEN_COMMAND = "mubinflow:open-command";

export function openCommand(mode: CommandMode = "go"): void {
  dispatchEvent(new CustomEvent(OPEN_COMMAND, { detail: mode }));
}
