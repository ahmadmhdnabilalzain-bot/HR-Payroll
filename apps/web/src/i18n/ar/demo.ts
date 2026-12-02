// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { demo as en } from "../en/demo";
import type { ArOf } from "../types";

export const demo: ArOf<typeof en> = {
  onlyLabel: "للعرض التجريبي فقط: ليس جزءا من المنتج",
  onlyTag: "للعرض التجريبي فقط",
  cmdGroup: "للعرض التجريبي فقط",
};

declare module "../types" {
  interface ArCatalogParts { demo: typeof demo }
}
