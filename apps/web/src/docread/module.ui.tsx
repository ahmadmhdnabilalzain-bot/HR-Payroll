import { defineUi } from "../kernel/ui";
import { DocreadView } from "./DocreadView";

export default defineUi({
  id: "docread",
  views: () => ({ docread: DocreadView }),
});
