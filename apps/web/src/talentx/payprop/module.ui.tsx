import { defineUi } from "../../kernel/ui";
import { PayPropView } from "./PayPropView";

export default defineUi({
  id: "talentx-payprop",
  views: () => ({ "talent-payprop": PayPropView }),
});
