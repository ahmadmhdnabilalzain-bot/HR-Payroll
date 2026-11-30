import { defineUi } from "../kernel/ui";
import { LearningFix } from "./ItemFix";
import { LearningView } from "./LearningView";

export default defineUi({
  id: "learning",
  views: () => ({ learning: LearningView }),
  fixes: () => ({ learning: (f) => <LearningFix id={f.id} /> }),
});
