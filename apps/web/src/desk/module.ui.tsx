import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DeskRouter = lazyNamed(
  () => import("./DeskRouter"), "DeskRouter");

export default defineUi({
  id: "desk",
  views: () => ({ desk: DeskRouter }),
});
