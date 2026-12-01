import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DeductionBasis = lazyNamed(
  () => import("./Page"), "DeductionBasis");

export default defineUi({
  id: "dedbasis",
  views: () => ({ dedbasis: DeductionBasis }),
});
