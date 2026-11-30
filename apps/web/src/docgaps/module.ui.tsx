import { defineUi } from "../kernel/ui";
import { DocGapsView } from "./DocGapsView";

export default defineUi({
  id: "docgaps",
  views: () => ({ docgaps: DocGapsView }),
});
