import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PartTimeView = lazyNamed(
  () => import("./PartTimeView"), "PartTimeView");

export default defineUi({
  id: "parttime",
  views: () => ({ parttime: PartTimeView }),
});
