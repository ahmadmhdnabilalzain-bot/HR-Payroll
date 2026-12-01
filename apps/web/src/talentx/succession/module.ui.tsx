import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const SuccessionView = lazyNamed(
  () => import("./SuccessionView"), "SuccessionView");

export default defineUi({
  id: "talentx-succession",
  views: () => ({ "talent-succession": SuccessionView }),
});
