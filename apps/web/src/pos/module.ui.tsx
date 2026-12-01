import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PosView = lazyNamed(
  () => import("./PosView"), "PosView");

export default defineUi({
  id: "pos",
  views: () => ({ pos: PosView }),
});
