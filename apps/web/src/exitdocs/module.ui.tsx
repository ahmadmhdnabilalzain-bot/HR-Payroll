import { defineUi } from "../kernel/ui";
import { MyDocView } from "./MyDoc";

export default defineUi({
  id: "exitdocs",
  views: () => ({ exitdoc: MyDocView }),
});
