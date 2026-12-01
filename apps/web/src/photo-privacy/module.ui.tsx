import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PhotoPrivacy = lazyNamed(
  () => import("./PhotoPrivacy"), "PhotoPrivacy");

export default defineUi({
  id: "photo-privacy",
  views: () => ({ "photo-privacy": PhotoPrivacy }),
});
