import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const VerifyView = lazyNamed(
  () => import("./VerifyView"), "VerifyView");

export default defineUi({
  id: "talentx-verify",
  views: () => ({ "talent-verify": VerifyView }),
});
