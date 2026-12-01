import { defineUi } from "../kernel/ui";
import { InternalView } from "./View";

export default defineUi({
  id: "internaljobs",
  views: () => ({ "internal-jobs": InternalView }),
});
