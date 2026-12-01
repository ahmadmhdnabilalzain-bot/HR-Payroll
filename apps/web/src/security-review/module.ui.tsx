import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const SecurityReview = lazyNamed(
  () => import("./SecurityReview"), "SecurityReview");

export default defineUi({
  id: "security-review",
  views: () => ({ "security-review": SecurityReview }),
});
