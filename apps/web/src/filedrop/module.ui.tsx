import { defineUi } from "../kernel/ui";
import { FileDropView } from "./FileDropView";

export default defineUi({
  id: "filedrop",
  views: () => ({ filedrop: FileDropView }),
});
