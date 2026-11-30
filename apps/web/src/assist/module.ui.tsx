import { defineUi } from "../kernel/ui";
import { AssistView } from "./AssistView";

export default defineUi({
  id: "assist",
  views: () => ({ assist: AssistView }),
});
