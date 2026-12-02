/**
 * What the leave module adds, read by kernel-registry.test.ts. The
 * decline with its reason is a base reducer case (demo/state.tsx), not a
 * slice reducer, and its trail line is written by demo/audit-actions.ts
 * (declinedLeave).
 */
export default {
  audits: [
    "decline-leave",
  ],
  stateKeys: [
    "declineReasons",
  ],
};
