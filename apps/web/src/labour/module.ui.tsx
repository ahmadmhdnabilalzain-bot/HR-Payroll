import { defineUi } from "../kernel/ui";
import { LabourView } from "./LabourView";

export default defineUi({
  id: "labour",
  views: () => ({ labour: LabourView }),
});
