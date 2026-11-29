import { defineUi } from "../kernel/ui";
import { ItemPage } from "./ItemPage";

export default defineUi({
  id: "item",
  views: () => ({
    item: ItemPage,
  }),
});
