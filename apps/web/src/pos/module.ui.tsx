import { defineUi } from "../kernel/ui";
import { PosView } from "./PosView";

export default defineUi({
  id: "pos",
  views: () => ({ pos: PosView }),
});
