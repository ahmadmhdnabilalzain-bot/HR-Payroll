import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BackFromLeave = lazyNamed(
  () => import("./Page"), "BackFromLeave");

export default defineUi({
  id: "resume",
  views: () => ({ resume: BackFromLeave }),
});
