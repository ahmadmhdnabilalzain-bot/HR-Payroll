import { defineUi } from "../kernel/ui";
import { LearningFix } from "./ItemFix";
import { lazyNamed } from "../kernel/lazy";

const LearningView = lazyNamed(
  () => import("./LearningView"), "LearningView");

export default defineUi({
  id: "learning",
  views: () => ({ learning: LearningView }),
  fixes: () => ({ learning: (f) => <LearningFix id={f.id} /> }),
});
