import { defineUi } from "../kernel/ui";
import { OtherView } from "./OtherView";

export default defineUi({
  id: "otherpay",
  views: () => ({ otherpay: OtherView }),
});
