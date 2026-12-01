import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const LabourRulesView = lazyNamed(
  () => import("./LabourRulesView"), "LabourRulesView");

export default defineUi({
  id: "labourrules",
  views: () => ({ labourrules: LabourRulesView }),
});
