import { defineUi } from "../kernel/ui";
import { PayHistView } from "./View";

export default defineUi({
  id: "payhist",
  views: () => ({ payhist: PayHistView }),
});
