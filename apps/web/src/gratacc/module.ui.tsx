import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const GratAccView = lazyNamed(
  () => import("./GratAccView"), "GratAccView");

export default defineUi({
  id: "gratacc",
  views: () => ({ gratacc: GratAccView }),
});
