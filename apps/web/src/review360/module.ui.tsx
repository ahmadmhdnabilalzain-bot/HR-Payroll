import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const Review360View = lazyNamed(
  () => import("./Review360View"), "Review360View");

export default defineUi({
  id: "review360",
  views: () => ({ review360: Review360View }),
});
