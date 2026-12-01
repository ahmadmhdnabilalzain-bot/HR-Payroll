/**
 * Continuous location punching for field staff: the sampler schedule
 * (inside the shift only, at least 10 minutes apart, capped per
 * shift), the geofence check, the consent gate, the Demo location
 * source (fictional UAE places), retention and the day trail. Pure: no
 * clock, network or storage; the app passes every date and time in.
 * Separate from the work-from-home agent, which keeps its own rules.
 */
export * from "./types";
export * from "./geo";
export * from "./schedule";
export * from "./consent";
export * from "./demo-source";
export * from "./retention";
export * from "./trail";
