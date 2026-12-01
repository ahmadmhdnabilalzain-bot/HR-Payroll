import { defineUi } from "../kernel/ui";
import { PreboardingView } from "./View";

export default defineUi({
  id: "preboarding",
  views: () => ({ preboarding: PreboardingView }),
});
