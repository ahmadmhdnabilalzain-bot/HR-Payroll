import { defineUi } from "../kernel/ui";
import { PayablesView } from "./PayablesView";

export default defineUi({
  id: "payables",
  views: () => ({ payables: PayablesView }),
});
