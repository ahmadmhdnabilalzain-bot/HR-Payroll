import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const Switches = lazyNamed(
  () => import("./Switches"), "Switches");

export default defineUi({
  id: "talentx-switch",
  views: () => ({ "talent-extras": Switches }),
});
