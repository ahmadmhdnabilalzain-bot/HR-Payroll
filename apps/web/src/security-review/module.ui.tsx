import { defineUi } from "../kernel/ui";
import { SecurityReview } from "./SecurityReview";

export default defineUi({
  id: "security-review",
  views: () => ({ "security-review": SecurityReview }),
});
