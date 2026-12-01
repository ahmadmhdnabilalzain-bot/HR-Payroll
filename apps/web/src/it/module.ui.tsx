import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ItView = lazyNamed(
  () => import("./ItView"), "ItView");

export default defineUi({
  id: "it",
  views: () => ({
    it: ItView,
  }),
});
