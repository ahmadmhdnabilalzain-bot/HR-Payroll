import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const OtherView = lazyNamed(
  () => import("./OtherView"), "OtherView");

export default defineUi({
  id: "otherpay",
  views: () => ({ otherpay: OtherView }),
});
