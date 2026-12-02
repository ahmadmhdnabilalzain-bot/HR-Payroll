/**
 * The one switch for every demo-only control: the seat switches, the
 * demo clock and connection, the sample helpers, the reset and the
 * "Demo only" command group. Read from the build flag
 * VITE_DEMO_CONTROLS; unset (or any value but off, false, 0) means ON,
 * so the demonstration is unchanged. With it OFF no demo control, demo
 * wording or sample helper is rendered, and the product still works
 * for the seat that is signed in.
 *
 * Tests set the value with setDemoControlsShown and restore it with
 * null; the build value is read once, here.
 */
const OFF = new Set(["off", "false", "0"]);

export function demoControlsFlag(raw: string | undefined): boolean {
  return raw === undefined || !OFF.has(raw.trim().toLowerCase());
}

let override: boolean | null = null;
const built = demoControlsFlag(import.meta.env.VITE_DEMO_CONTROLS);

/** True when demo-only controls and their wording are shown. */
export function demoControlsShown(): boolean {
  return override ?? built;
}

/** Tests only: force the switch, or null to restore the build value. */
export function setDemoControlsShown(v: boolean | null): void {
  override = v;
}
