import { defineUi } from "../../kernel/ui";
import { IntelPayView } from "./IntelPayView";

export default defineUi({
  id: "intel-pay",
  views: () => ({ "intel-pay": IntelPayView }),
});
