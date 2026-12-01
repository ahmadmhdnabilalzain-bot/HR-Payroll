import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const SecondStepPage = lazyNamed(
  () => import("./SecondStepPage"), "SecondStepPage");

export default defineUi({
  id: "second-step",
  views: () => ({ "second-step": SecondStepPage }),
});
