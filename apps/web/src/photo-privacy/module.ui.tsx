import { defineUi } from "../kernel/ui";
import { PhotoPrivacy } from "./PhotoPrivacy";

export default defineUi({
  id: "photo-privacy",
  views: () => ({ "photo-privacy": PhotoPrivacy }),
});
