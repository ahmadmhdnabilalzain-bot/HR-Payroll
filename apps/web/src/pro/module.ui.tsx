import { defineUi } from "../kernel/ui";
import { ProPortal } from "./ProPortal";

export default defineUi({
  id: "pro",
  views: () => ({
    pro: ProPortal,
  }),
});
