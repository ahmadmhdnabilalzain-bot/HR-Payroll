import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ResidencyView = lazyNamed(
  () => import("./ResidencyView"), "ResidencyView");

export default defineUi({
  id: "residency",
  views: () => ({ residency: ResidencyView }),
});
