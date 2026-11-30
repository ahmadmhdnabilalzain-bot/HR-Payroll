/**
 * The reminder's default numbers. Kept in a file of its own, with no
 * imports, so the module's manifest (module.ts) can name them without
 * a cycle through the tenant and the registry.
 */
export const DEFAULTS = {
  idleMinutes: 10,
  countdownSeconds: 60,
  longSessionHours: 8,
} as const;
