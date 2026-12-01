import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PartleaveView = lazyNamed(
  () => import("./PartleaveView"), "PartleaveView");

export default defineUi({
  id: "partleave",
  views: () => ({ partleave: PartleaveView }),
});
