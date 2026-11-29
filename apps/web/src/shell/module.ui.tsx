import { defineUi } from "../kernel/ui";
import { SectionPage } from "./SectionPage";

export default defineUi({
  id: "shell",
  views: () => ({
    s: SectionPage,
  }),
});
