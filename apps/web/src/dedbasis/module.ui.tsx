import { defineUi } from "../kernel/ui";
import { DeductionBasis } from "./Page";

export default defineUi({
  id: "dedbasis",
  views: () => ({ dedbasis: DeductionBasis }),
});
