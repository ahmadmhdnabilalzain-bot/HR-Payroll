import { defineUi } from "../kernel/ui";
import { LabourRulesView } from "./LabourRulesView";

export default defineUi({
  id: "labourrules",
  views: () => ({ labourrules: LabourRulesView }),
});
