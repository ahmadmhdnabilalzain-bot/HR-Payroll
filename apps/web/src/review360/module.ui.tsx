import { defineUi } from "../kernel/ui";
import { Review360View } from "./Review360View";

export default defineUi({
  id: "review360",
  views: () => ({ review360: Review360View }),
});
