import { defineUi } from "../../kernel/ui";
import { VerifyView } from "./VerifyView";

export default defineUi({
  id: "talentx-verify",
  views: () => ({ "talent-verify": VerifyView }),
});
