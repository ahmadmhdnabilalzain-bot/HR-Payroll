import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const AssessView = lazyNamed(
  () => import("./AssessView"), "AssessView");

export default defineUi({
  id: "talentx-assess",
  views: () => ({ "talent-assess": AssessView }),
});
