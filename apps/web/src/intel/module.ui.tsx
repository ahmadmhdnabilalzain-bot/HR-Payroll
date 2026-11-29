import { defineUi } from "../kernel/ui";
import { IntelRouter } from "./IntelRouter";

export default defineUi({
  id: "intel",
  views: () => ({ intel: IntelRouter }),
});
