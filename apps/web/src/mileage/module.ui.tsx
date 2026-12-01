import { defineUi } from "../kernel/ui";
import { MileageView } from "./MileageView";

export default defineUi({
  id: "mileage",
  views: () => ({ mileage: MileageView }),
});
