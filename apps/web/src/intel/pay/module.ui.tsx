import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const IntelPayView = lazyNamed(
  () => import("./IntelPayView"), "IntelPayView");

export default defineUi({
  id: "intel-pay",
  views: () => ({ "intel-pay": IntelPayView }),
});
