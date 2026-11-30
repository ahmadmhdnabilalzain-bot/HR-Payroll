import { defineUi } from "../kernel/ui";
import { PartleaveView } from "./PartleaveView";

export default defineUi({
  id: "partleave",
  views: () => ({ partleave: PartleaveView }),
});
