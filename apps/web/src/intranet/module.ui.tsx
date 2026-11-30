import { defineUi } from "../kernel/ui";
import { IntranetView } from "./IntranetView";

export default defineUi({
  id: "intranet",
  views: () => ({ intranet: IntranetView }),
});
