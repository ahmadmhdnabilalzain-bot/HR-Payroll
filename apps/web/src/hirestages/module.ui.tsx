import { defineUi } from "../kernel/ui";
import { StagesView } from "./Editor";

export default defineUi({
  id: "hirestages",
  views: () => ({ "hire-stages": StagesView }),
});
