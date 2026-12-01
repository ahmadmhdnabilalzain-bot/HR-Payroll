/**
 * The three B3 features (pre-boarding, candidate portal, benefits) are
 * OFF in the master demo. Each feature keeps its own switch in its own
 * slice; this mirror holds the current values so the navigation
 * registry (no state in hand, see nav/registry.ts) can hide their
 * areas. DemoProvider writes it on each render, the same pattern as
 * talentx/switch/mirror.ts. Writing the same value twice is harmless.
 */
export type B3Feature = "preboarding" | "candidate" | "benefits";

export const B3_FEATURES: readonly B3Feature[] = ["preboarding",
  "candidate", "benefits"];

export type B3On = Record<B3Feature, boolean>;

export const B3_OFF: B3On = { preboarding: false, candidate: false,
  benefits: false };

let current: B3On = { ...B3_OFF };

export function mirrorB3(on: B3On): void {
  current = { ...on };
}

export const b3On = (f: B3Feature): boolean => current[f];

/** Area ids start with their feature id and a dot: "benefits.catalogue".
 * Any other prefix (the Setup entry `b3setup.*`) is always listed. */
export function b3AreaOn(areaId: string): boolean {
  const head = areaId.split(".", 1)[0];
  const f = B3_FEATURES.find((x) => x === head);
  return f === undefined || current[f];
}

/** Tests: back to everything off. */
export function resetB3(): void {
  current = { ...B3_OFF };
}
