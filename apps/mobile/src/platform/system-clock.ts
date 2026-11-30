import type { Clock } from "../core/clock";

// This file and the entry point (index.tsx) are the only places the
// real clock is read. Everything else takes a Clock as an argument.
export const systemClock: Clock = { now: () => new Date() };
