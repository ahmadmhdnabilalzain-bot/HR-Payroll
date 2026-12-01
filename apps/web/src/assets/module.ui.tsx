import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const AssetsView = lazyNamed(
  () => import("./AssetsView"), "AssetsView");

export default defineUi({
  id: "assets",
  views: () => ({ assets: AssetsView }),
});
