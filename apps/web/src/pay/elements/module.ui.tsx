import { defineUi } from "../../kernel/ui";
import { ElementsView } from "./ElementsView";

export default defineUi({
  id: "pay-elements",
  views: () => ({ payelements: ElementsView }),
});
