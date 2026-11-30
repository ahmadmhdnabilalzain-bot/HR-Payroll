import { defineUi } from "../kernel/ui";
import { SecondStepPage } from "./SecondStepPage";

export default defineUi({
  id: "second-step",
  views: () => ({ "second-step": SecondStepPage }),
});
