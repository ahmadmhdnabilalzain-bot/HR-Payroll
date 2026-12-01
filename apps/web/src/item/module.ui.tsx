import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ItemPage = lazyNamed(
  () => import("./ItemPage"), "ItemPage");

export default defineUi({
  id: "item",
  views: () => ({
    item: ItemPage,
  }),
});
