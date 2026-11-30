import { defineUi } from "../kernel/ui";
import { PartTimeView } from "./PartTimeView";

export default defineUi({
  id: "parttime",
  views: () => ({ parttime: PartTimeView }),
});
