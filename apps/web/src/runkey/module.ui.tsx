import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const StartRun = lazyNamed(
  () => import("./Page"), "StartRun");

export default defineUi({
  id: "runkey",
  views: () => ({ runkey: StartRun }),
});
