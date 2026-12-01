import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const IntelRouter = lazyNamed(
  () => import("./IntelRouter"), "IntelRouter");

export default defineUi({
  id: "intel",
  views: () => ({ intel: IntelRouter }),
});
