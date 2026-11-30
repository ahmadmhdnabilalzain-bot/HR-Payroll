import { defineUi } from "../kernel/ui";
import { ResidencyView } from "./ResidencyView";

export default defineUi({
  id: "residency",
  views: () => ({ residency: ResidencyView }),
});
