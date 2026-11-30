import { defineUi } from "../kernel/ui";
import { MarketingView } from "./MarketingView";

export default defineUi({
  id: "marketing",
  views: () => ({ marketing: MarketingView }),
});
