import { defineUi } from "../kernel/ui";
import { CalsyncView } from "./CalsyncView";

export default defineUi({
  id: "calsync",
  views: () => ({ calsync: CalsyncView }),
});
