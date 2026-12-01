import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const ElementsView = lazyNamed(
  () => import("./ElementsView"), "ElementsView");

export default defineUi({
  id: "pay-elements",
  views: () => ({ payelements: ElementsView }),
});
