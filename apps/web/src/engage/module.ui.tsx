import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const EngageView = lazyNamed(
  () => import("./EngageView"), "EngageView");

export default defineUi({
  id: "engage",
  views: () => ({ engage: EngageView }),
});
