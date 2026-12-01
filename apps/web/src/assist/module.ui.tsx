import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const AssistView = lazyNamed(
  () => import("./AssistView"), "AssistView");

export default defineUi({
  id: "assist",
  views: () => ({ assist: AssistView }),
});
