import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const PayPropView = lazyNamed(
  () => import("./PayPropView"), "PayPropView");

export default defineUi({
  id: "talentx-payprop",
  views: () => ({ "talent-payprop": PayPropView }),
});
