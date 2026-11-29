import { FLAG_DEFAULTS, type ModuleId } from "./types";

/**
 * The tenant's module flags as the navigation reads them. The
 * navigation registry has no state in hand (its functions take only a
 * role), so the slice writes the current flags here whenever they
 * change, and `moduleOn` reads them. Writing the same value twice is
 * harmless, so a reducer that runs twice does no harm.
 */
let current: Record<ModuleId, boolean> = { ...FLAG_DEFAULTS.demo };

export function mirrorFlags(flags: Record<ModuleId, boolean>): void {
  current = { ...flags };
}

export const moduleOn = (id: string): boolean =>
  (current as Record<string, boolean>)[id] !== false;

/** Tests: back to the demo tenant's defaults. */
export function resetFlags(): void {
  current = { ...FLAG_DEFAULTS.demo };
}
