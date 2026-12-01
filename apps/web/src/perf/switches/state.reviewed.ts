/** Module-level state here, reviewed (see module-state.test.ts). */
export default {
  "src/perf/switches/mirror.ts":
    "performance extras switch mirror: the reducer and the provider write " +
    "it from state on every change, so the navigation filter reads it; " +
    "a reload restores it from the store",
};
