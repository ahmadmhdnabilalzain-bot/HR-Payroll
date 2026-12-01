import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const CalsyncView = lazyNamed(
  () => import("./CalsyncView"), "CalsyncView");

export default defineUi({
  id: "calsync",
  views: () => ({ calsync: CalsyncView }),
});
