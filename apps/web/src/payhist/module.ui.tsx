import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PayHistView = lazyNamed(
  () => import("./View"), "PayHistView");

export default defineUi({
  id: "payhist",
  views: () => ({ payhist: PayHistView }),
});
