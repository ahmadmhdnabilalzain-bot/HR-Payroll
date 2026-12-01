import { defineUi } from "../kernel/ui";
import { BenefitsView } from "./BenefitsView";

export default defineUi({
  id: "benefits",
  views: () => ({ benefits: BenefitsView }),
});
