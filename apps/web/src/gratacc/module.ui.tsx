import { defineUi } from "../kernel/ui";
import { GratAccView } from "./GratAccView";

export default defineUi({
  id: "gratacc",
  views: () => ({ gratacc: GratAccView }),
});
