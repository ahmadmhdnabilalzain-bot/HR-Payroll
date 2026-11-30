import { MFG_TYPES } from "./state";

/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "mfg.overview", "mfg.parts", "mfg.boms", "mfg.routings", "mfg.orders",
    "mfg.mrp", "mfg.capacity", "mfg.costing",
  ],
  sections: [
    "mfg",
  ],
  reducers: [...MFG_TYPES],
  stateKeys: [
    "mfg",
  ],
  slices: 1,
};
