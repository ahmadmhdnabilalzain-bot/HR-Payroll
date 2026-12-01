import { defineUi } from "../../kernel/ui";
import { FeedbackView } from "./FeedbackView";

export default defineUi({
  id: "perf-feedback",
  views: () => ({ "perf-feedback": FeedbackView }),
});
