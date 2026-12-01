import { defineUi } from "../kernel/ui";
import { DirView } from "./DirView";

export default defineUi({
  id: "directory-sync",
  views: () => ({ "directory-sync": DirView }),
});
