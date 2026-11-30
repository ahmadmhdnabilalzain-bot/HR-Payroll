/**
 * Whether the last thing the person did was a key press (rather than a
 * pointer press), so a surface opened from the keyboard can skip its
 * motion (concept D: no animation on a keyboard action; pointer opens
 * animate). Listens in the capture phase, once per page; display only,
 * nothing else reads it.
 */
let keyed = false;
let listening = false;

function listen(): void {
  if (listening || typeof addEventListener !== "function") return;
  listening = true;
  addEventListener("keydown", () => { keyed = true; }, true);
  addEventListener("pointerdown", () => { keyed = false; }, true);
}

listen();

/** True when the latest press was a key. */
export function lastInputWasKey(): boolean {
  return keyed;
}
